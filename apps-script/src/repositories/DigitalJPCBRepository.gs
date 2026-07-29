/**
 * Body & Paint Management System (BPMS) - Digital JPCB Repository
 * 
 * Provides data access operations for the Digital Job Progress Control Board (JPCB):
 * Loading board columns, drag-and-drop card movements, queue ordering, stall capacity
 * verification, and real-time stage status updates.
 * 
 * @module DigitalJPCBRepository
 */

const DigitalJPCBRepository = (function () {
  'use strict';

  const headerRepo = BaseRepository.create(Config.SHEETS.JOB_HEADER, 'jobId');
  const processRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS, 'processId');
  const stallRepo = BaseRepository.create(Config.SHEETS.MASTER_STALL, 'stallId');
  const userRepo = BaseRepository.create(Config.SHEETS.MASTER_USER, 'userId');
  const stopRepo = BaseRepository.create(Config.SHEETS.JOB_STOP, 'stopId');

  /**
   * Retrieves full Digital JPCB Board structure grouped by stage columns.
   * Why: Renders shop-floor Kanban board with real-time card positions, SLA badges, and stall assignments.
   * 
   * @param {Object} [filters] - { saUserId, technicianId, priority, search, stageCode }
   * @returns {Object} { columns: Array<Object>, totalActiveJobs: number, updatedAt: string }
   */
  function getBoardData(filters) {
    const f = filters || {};
    const stages = JPCBStatus.STAGE_SEQUENCE;
    
    // Load active job headers
    const allHeaders = headerRepo.readAll().filter(j => j.isDeleted !== true && j.statusId !== 'DELIVERED' && j.statusId !== 'CANCELLED');
    
    // Load active processes
    const allProcesses = processRepo.readAll().filter(p => p.isDeleted !== true);

    // Load active stops for pause indicators
    const activeStops = stopRepo.readAll().filter(s => s.status === 'ACTIVE_STOP' || !s.resolvedAt);

    // Load users & stalls for label resolution
    const users = userRepo.readAll();
    const stalls = stallRepo.readAll();

    const userMap = {};
    users.forEach(u => { userMap[u.userId || u.callId] = u.fullName || u.username; });

    const stallMap = {};
    stalls.forEach(s => { stallMap[s.stallId || s.callId] = s.stallName || s.stallId; });

    const stopMap = {};
    activeStops.forEach(st => { stopMap[st.jobId] = st; });

    // Filter headers based on user query
    const filteredHeaders = allHeaders.filter(h => {
      if (f.saUserId && h.advisorId != f.saUserId) return false;
      if (f.priority && String(h.priorityLevel || h.claimType || '').toUpperCase() !== String(f.priority).toUpperCase()) return false;
      if (f.search) {
        const q = String(f.search).toLowerCase();
        const plate = String(h.plateNo || '').toLowerCase();
        const vin = String(h.vinNo || '').toLowerCase();
        const jobNo = String(h.jobNo || '').toLowerCase();
        const model = String(h.vehicleModel || '').toLowerCase();
        if (plate.indexOf(q) === -1 && vin.indexOf(q) === -1 && jobNo.indexOf(q) === -1 && model.indexOf(q) === -1) {
          return false;
        }
      }
      return true;
    });

    // Map headers into cards
    const cardsByStage = {};
    stages.forEach(s => { cardsByStage[s] = []; });

    filteredHeaders.forEach(job => {
      const currentStage = String(job.currentProcessId || job.stageId || job.currentStage || 'BUFFER').toUpperCase();
      const targetStage = cardsByStage[currentStage] ? currentStage : 'BUFFER';

      // Find current active process record
      const process = allProcesses.find(p => p.jobId == job.jobId && p.isCurrent === true) ||
                      allProcesses.find(p => p.jobId == job.jobId && String(p.processCode).toUpperCase() === targetStage) ||
                      {};

      // Compute SLA elapsed percentage
      const intakeTime = job.vehicleInDate || job.createdAt;
      const promisedTime = job.promisedDeliveryDate;
      const slaPct = Utils.calculateSlaPercentage(intakeTime, promisedTime, new Date());

      const isStopped = !!stopMap[job.jobId];
      const stopInfo = stopMap[job.jobId];

      const card = {
        jobId: job.jobId,
        jobNo: job.jobNo || job.jobId,
        plateNo: job.plateNo,
        vinNo: job.vinNo,
        vehicleModel: job.vehicleModel || `${job.make || ''} ${job.model || ''}`.trim(),
        claimType: job.claimType || 'CASH',
        repairLevel: job.repairLevel || 'LIGHT',
        priority: job.priorityLevel || job.priority || 'NORMAL',
        status: job.statusId || job.status || 'IN_PROGRESS',
        stageCode: targetStage,
        queuePosition: Number(process.queuePosition || 1),
        technicianId: process.technicianId || null,
        technicianName: process.technicianId ? (userMap[process.technicianId] || process.technicianId) : null,
        stallId: process.stallId || null,
        stallName: process.stallId ? (stallMap[process.stallId] || process.stallId) : null,
        advisorId: job.advisorId,
        advisorName: userMap[job.advisorId] || job.advisorId,
        slaPercentage: slaPct,
        estimatedCost: Number(job.estimationAmount || 0),
        isStopped: isStopped,
        stopReason: stopInfo ? stopInfo.stopReason : null,
        stoppedAt: stopInfo ? stopInfo.startAt : null,
        qcStatus: process.qcStatus || 'PENDING',
        reworkCount: Number(process.reworkCount || 0),
        startedAt: process.startAt || null,
        updatedAt: job.updatedAt || job.createdAt
      };

      cardsByStage[targetStage].push(card);
    });

    // Sort cards in each stage column by queuePosition asc, then priority weight
    const columns = stages.map(stageCode => {
      const cards = cardsByStage[stageCode] || [];
      cards.sort((a, b) => {
        if (a.queuePosition !== b.queuePosition) return a.queuePosition - b.queuePosition;
        const wA = JPCBStatus.PRIORITY_WEIGHT[a.priority] || 4;
        const wB = JPCBStatus.PRIORITY_WEIGHT[b.priority] || 4;
        return wA - wB;
      });

      return {
        stageCode: stageCode,
        title: getStageTitle(stageCode),
        count: cards.length,
        cards: cards
      };
    });

    return {
      columns: columns,
      totalActiveJobs: filteredHeaders.length,
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Helper to resolve display title for stage codes.
   * @private
   */
  function getStageTitle(stageCode) {
    const titles = {
      BUFFER: '1. Reception Buffer',
      DISASSEMBLY: '2. Disassembly',
      BODY_REPAIR: '3. Body Repair',
      SURFACE_PREP: '4. Surface Prep',
      SPRAY_BOOTH: '5. Spray Booth',
      REASSEMBLY: '6. Reassembly',
      FINAL_QC: '7. Final QC',
      DELIVERY: '8. Delivery Ready'
    };
    return titles[stageCode] || stageCode;
  }

  /**
   * Retrieves active job process records for a stage, ordered by queue_position.
   * 
   * @param {string} stageCode 
   * @returns {Array<Object>}
   */
  function getJobsByQueue(stageCode) {
    if (!stageCode) return [];
    const cleanStage = String(stageCode).toUpperCase();
    return processRepo.readAll()
      .filter(p => p.isDeleted !== true && String(p.processCode).toUpperCase() === cleanStage && p.isCurrent === true)
      .sort((a, b) => Number(a.queuePosition || 1) - Number(b.queuePosition || 1));
  }

  /**
   * Updates job stage, creates/updates active process, and sets queue position.
   * 
   * @param {string} jobId 
   * @param {string} targetStage 
   * @param {number} targetPosition 
   * @param {string} [technicianId] 
   * @param {string} [stallId] 
   * @param {string} [notes] 
   * @returns {Object} Updated job header entity.
   */
  function updateJobStageAndPosition(jobId, targetStage, targetPosition, technicianId, stallId, notes) {
    const job = headerRepo.findById(jobId);
    if (!job) throw new Error(`[DigitalJPCBRepository] Job '${jobId}' not found`);

    const nowIso = Utils.formatIsoDate();
    const cleanStage = String(targetStage).toUpperCase();

    // 1. Mark existing active process as not current
    const activeProcesses = processRepo.readAll().filter(p => p.jobId == jobId && p.isCurrent === true);
    activeProcesses.forEach(p => {
      processRepo.update(p.processId, {
        isCurrent: false,
        updatedAt: nowIso
      });
    });

    // 2. Find or create process record for target stage
    let targetProcess = processRepo.findOne(p => p.jobId == jobId && String(p.processCode).toUpperCase() === cleanStage);

    if (targetProcess) {
      targetProcess = processRepo.update(targetProcess.processId, {
        isCurrent: true,
        queuePosition: targetPosition || 1,
        technicianId: technicianId || targetProcess.technicianId || null,
        stallId: stallId || targetProcess.stallId || null,
        statusId: 'IN_PROGRESS',
        remark: notes || targetProcess.remark || null,
        updatedAt: nowIso
      });
    } else {
      targetProcess = processRepo.save({
        jobId: jobId,
        processCode: cleanStage,
        queuePosition: targetPosition || 1,
        technicianId: technicianId || null,
        stallId: stallId || null,
        isCurrent: true,
        isCompleted: false,
        statusId: 'IN_PROGRESS',
        remark: notes || null,
        createdAt: nowIso,
        updatedAt: nowIso
      });
    }

    // 3. Update Job Header
    const updatedHeader = headerRepo.update(jobId, {
      currentProcessId: cleanStage,
      currentStage: cleanStage,
      statusId: 'IN_PROGRESS',
      updatedAt: nowIso
    });

    Logger.info(`[DigitalJPCBRepository] Moved Job '${jobId}' to stage '${cleanStage}' at position ${targetPosition}`);
    return updatedHeader;
  }

  /**
   * Batch updates queue positions for a given stage code.
   * 
   * @param {string} stageCode 
   * @param {Object} positionMap - Hashmap of { jobId: positionNumber }
   */
  function updateQueuePositions(stageCode, positionMap) {
    if (!stageCode || !positionMap) return;
    const cleanStage = String(stageCode).toUpperCase();
    const activeProcesses = processRepo.readAll().filter(p => p.isDeleted !== true && String(p.processCode).toUpperCase() === cleanStage && p.isCurrent === true);

    activeProcesses.forEach(p => {
      if (positionMap[p.jobId] !== undefined) {
        processRepo.update(p.processId, {
          queuePosition: Number(positionMap[p.jobId]),
          updatedAt: Utils.formatIsoDate()
        });
      }
    });
  }

  /**
   * Calculates current occupied vehicles in a specific stall/bay.
   * 
   * @param {string} stallId 
   * @returns {number} Active vehicle count in stall.
   */
  function getStallOccupancy(stallId) {
    if (!stallId) return 0;
    const cleanStall = String(stallId).trim();
    const active = processRepo.readAll().filter(p => {
      return p.isDeleted !== true &&
        p.isCurrent === true &&
        String(p.stallId).trim() === cleanStall &&
        p.statusId !== 'COMPLETED';
    });
    return active.length;
  }

  /**
   * Verifies if a stall has reached maximum vehicle capacity per BR-STALL-001.
   * 
   * @param {string} stallId 
   * @returns {Object} { isFull: boolean, occupancy: number, maxCapacity: number }
   */
  function checkStallCapacity(stallId) {
    if (!stallId) return { isFull: false, occupancy: 0, maxCapacity: 1 };
    const stall = stallRepo.findOne(s => String(s.stallId).trim() === String(stallId).trim());
    const maxCapacity = stall ? Number(stall.maxCapacity || 1) : 1;
    const occupancy = getStallOccupancy(stallId);

    return {
      isFull: occupancy >= maxCapacity,
      occupancy: occupancy,
      maxCapacity: maxCapacity
    };
  }

  return {
    getBoardData: getBoardData,
    getJobsByQueue: getJobsByQueue,
    updateJobStageAndPosition: updateJobStageAndPosition,
    updateQueuePositions: updateQueuePositions,
    getStallOccupancy: getStallOccupancy,
    checkStallCapacity: checkStallCapacity
  };
})();
