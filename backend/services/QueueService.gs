/**
 * Body & Paint Management System (BPMS) - Queue Service
 * 
 * Manages production queue positioning, O(1)/O(N) queue reordering, priority preemption
 * (EMERGENCY, REWORK, INSURANCE_SLA, NORMAL), and stall capacity allocation rules (BR-STALL-*).
 * 
 * @module QueueService
 */

const QueueService = (function () {
  'use strict';

  const stallRepo = BaseRepository.create(Config.SHEETS.MASTER_STALL, 'stallId');

  /**
   * Reorders cards within a stage column when a user moves a card to target position.
   * Why: Guarantees sequential 1..N queue ordering with zero position gaps or duplicates.
   * 
   * @param {string} stageCode 
   * @param {string} jobId 
   * @param {number} newPosition - 1-based index target position.
   * @returns {Object} Updated position hashmap { jobId: positionNumber }.
   */
  function reorderQueue(stageCode, jobId, newPosition) {
    if (!stageCode || !jobId) throw new Error('[QueueService] stageCode and jobId required for reorder');

    const queue = DigitalJPCBRepository.getJobsByQueue(stageCode);
    const targetPos = Math.max(1, Math.min(newPosition || 1, queue.length + 1));

    // Remove target job if already in queue
    const remaining = queue.filter(item => item.jobId != jobId);

    // Insert job into target position (1-indexed)
    remaining.splice(targetPos - 1, 0, { jobId: jobId });

    // Re-index sequentially from 1..N
    const positionMap = {};
    remaining.forEach((item, idx) => {
      positionMap[item.jobId] = idx + 1;
    });

    // Commit batch update
    DigitalJPCBRepository.updateQueuePositions(stageCode, positionMap);

    Logger.info(`[QueueService] Reordered queue for stage '${stageCode}'. Job '${jobId}' placed at #${targetPos}`);
    return positionMap;
  }

  /**
   * Inserts a job card into a stage queue automatically based on priority rules (BR-PRI-001..004).
   * - EMERGENCY (Rank 1): Inserts at position 1 (Preempts queue).
   * - REWORK (Rank 2): Placed after existing Emergency/Rework jobs.
   * - INSURANCE_SLA (Rank 3): Placed ahead of Normal jobs.
   * - NORMAL (Rank 4): Placed at the end of queue (FIFO).
   * 
   * @param {string} stageCode 
   * @param {string} jobId 
   * @param {string} priority - Priority code ('EMERGENCY'|'REWORK'|'INSURANCE_SLA'|'NORMAL').
   * @returns {number} Assigned queue position.
   */
  function insertWithPriority(stageCode, jobId, priority) {
    if (!stageCode || !jobId) return 1;

    const queue = DigitalJPCBRepository.getJobsByQueue(stageCode);
    const cleanPriority = String(priority || 'NORMAL').toUpperCase();
    const newRank = JPCBStatus.PRIORITY_WEIGHT[cleanPriority] || 4;

    let insertIndex = queue.length; // Default at end for NORMAL

    if (cleanPriority === JPCBStatus.PRIORITY.EMERGENCY) {
      insertIndex = 0; // Top of queue
    } else {
      // Find first item with lower priority rank (higher numeric weight)
      for (let i = 0; i < queue.length; i++) {
        const itemPriority = String(queue[i].priorityLevel || queue[i].priority || 'NORMAL').toUpperCase();
        const itemRank = JPCBStatus.PRIORITY_WEIGHT[itemPriority] || 4;

        if (newRank < itemRank) {
          insertIndex = i;
          break;
        }
      }
    }

    const assignedPos = insertIndex + 1;
    reorderQueue(stageCode, jobId, assignedPos);

    Logger.info(`[QueueService] Priority insert for Job '${jobId}' (${cleanPriority}) into '${stageCode}' at #${assignedPos}`);
    return assignedPos;
  }

  /**
   * Validates stall/bay allocation against physical stall capacity, type compatibility, and maintenance status.
   * Rules: BR-STALL-001 (Capacity), BR-STALL-002 (Stage Type Matching).
   * 
   * @param {string} stallId 
   * @param {string} stageCode 
   * @returns {Object} { isValid: boolean, message: string|null, stall: Object|null }
   */
  function validateStallAllocation(stallId, stageCode) {
    if (!stallId) {
      return { isValid: true, message: null, stall: null }; // Optional stall assignment
    }

    const stall = stallRepo.findOne(s => String(s.stallId).trim() === String(stallId).trim());
    if (!stall) {
      return { isValid: false, message: `Stall '${stallId}' does not exist in master database.`, stall: null };
    }

    if (stall.isActive === false || stall.isDeleted === true) {
      return { isValid: false, message: `Stall '${stall.stallName || stallId}' is currently under maintenance or inactive.`, stall: stall };
    }

    // Check capacity
    const capacityCheck = DigitalJPCBRepository.checkStallCapacity(stallId);
    if (capacityCheck.isFull) {
      return {
        isValid: false,
        message: `Stall '${stall.stallName || stallId}' has reached maximum occupancy capacity (${capacityCheck.occupancy}/${capacityCheck.maxCapacity}).`,
        stall: stall
      };
    }

    // Check stage type compatibility (e.g. SPRAY_BOOTH requires SPRAY_BOOTH stall)
    if (stageCode) {
      const cleanStage = String(stageCode).toUpperCase();
      const stallType = String(stall.stallType || '').toUpperCase();

      const stageStallMap = {
        DISASSEMBLY: ['BODY', 'BODY_REPAIR_BAY', 'GENERAL'],
        BODY_REPAIR: ['BODY', 'BODY_REPAIR_BAY', 'GENERAL'],
        SURFACE_PREP: ['PREP', 'PREPARATION_BAY', 'GENERAL'],
        SPRAY_BOOTH: ['BOOTH', 'SPRAY_BOOTH'],
        REASSEMBLY: ['DETAILING', 'DETAILING_BAY', 'GENERAL'],
        FINAL_QC: ['INSPECTION', 'INSPECTION_BAY', 'GENERAL']
      };

      const allowedTypes = stageStallMap[cleanStage];
      if (allowedTypes && allowedTypes.indexOf(stallType) === -1) {
        return {
          isValid: false,
          message: `Stall type '${stallType}' is incompatible with stage '${cleanStage}'.`,
          stall: stall
        };
      }
    }

    return { isValid: true, message: null, stall: stall };
  }

  /**
   * Retrieves current position number of a job card within a stage queue.
   * 
   * @param {string} jobId 
   * @param {string} stageCode 
   * @returns {number} 1-based queue position.
   */
  function getQueuePosition(jobId, stageCode) {
    if (!jobId || !stageCode) return 1;
    const queue = DigitalJPCBRepository.getJobsByQueue(stageCode);
    const found = queue.find(q => q.jobId == jobId);
    return found ? Number(found.queuePosition || 1) : 1;
  }

  return {
    reorderQueue: reorderQueue,
    insertWithPriority: insertWithPriority,
    validateStallAllocation: validateStallAllocation,
    getQueuePosition: getQueuePosition
  };
})();
