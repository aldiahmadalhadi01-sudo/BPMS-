/**
 * Body & Paint Management System (BPMS) - Digital JPCB Service
 * 
 * Orchestrates high-level Digital JPCB board operations, Dual-Gate Validation Protocol
 * (Zero-Defect Gate BR-QC-001 + Stall Capacity Gate BR-STALL-001), drag-and-drop card movements,
 * queue reordering, and delegating to specialized services (Queue, Timeline, Production, QC).
 * 
 * @module DigitalJPCBService
 */

const DigitalJPCBService = (function () {
  'use strict';

  /**
   * Retrieves full Digital JPCB Board rendering state for Kanban view.
   * 
   * @param {Object} [filters] - { saUserId, technicianId, priority, search, stageCode }
   * @returns {Object} Board state payload with SLA summary and active cards.
   */
  function getBoardView(filters) {
    const board = DigitalJPCBRepository.getBoardData(filters);
    const slaBreaches = TimelineService.getSLABreachAlerts();

    return {
      columns: board.columns,
      totalActiveJobs: board.totalActiveJobs,
      slaBreachCount: slaBreaches.length,
      slaBreaches: slaBreaches.slice(0, 5), // Top 5 urgent SLA alerts
      updatedAt: board.updatedAt
    };
  }

  /**
   * Retrieves Gantt Timeline view payload.
   * 
   * @param {Object} [filters] - { startDate, endDate, technicianId, stageCode }
   * @returns {Object} Gantt payload.
   */
  function getGanttView(filters) {
    return TimelineService.getGanttView(filters);
  }

  /**
   * Executes drag-and-drop card movement across stages or within queue.
   * Enforces Dual-Gate Protocol:
   * Gate 1: Zero-Defect Gateway Rule (BR-QC-001)
   * Gate 2: Physical Stall Capacity & Type Matching (BR-STALL-001/002)
   * 
   * @param {Object} movePayload - { jobId, targetStage, targetPosition, technicianId, bayId, notes }
   * @returns {Object} Updated job header & queue position summary.
   */
  function moveJob(movePayload) {
    // 1. Schema Validation
    const validationErrors = JPCBValidator.validateMoveJob(movePayload);
    if (validationErrors && validationErrors.length > 0) {
      throw new Error(`Move job payload invalid: ${validationErrors.map(e => e.message).join('; ')}`);
    }

    const jobId = movePayload.jobId;
    const targetStage = String(movePayload.targetStage).toUpperCase();
    const targetPos = Number(movePayload.targetPosition || 1);
    const technicianId = movePayload.technicianId || null;
    const stallId = movePayload.bayId || movePayload.stallId || null;
    const notes = movePayload.notes || null;

    // 2. Dual-Gate Protocol - Gate 1: Zero-Defect Gateway Check (BR-QC-001)
    const qcCheck = QCService.verifyGatewayPassed(jobId, targetStage);
    if (!qcCheck.isValid) {
      throw new Error(qcCheck.message);
    }

    // 3. Dual-Gate Protocol - Gate 2: Stall Capacity Check (BR-STALL-001)
    if (stallId) {
      const stallCheck = QueueService.validateStallAllocation(stallId, targetStage);
      if (!stallCheck.isValid) {
        throw new Error(stallCheck.message);
      }
    }

    // 4. Atomic Lock execution for transactional write integrity
    const lock = LockService.getScriptLock();
    try {
      lock.waitLock(10000); // Wait up to 10 seconds

      // 5. Update stage and active process
      const updatedJob = DigitalJPCBRepository.updateJobStageAndPosition(
        jobId,
        targetStage,
        targetPos,
        technicianId,
        stallId,
        notes
      );

      // 6. Reorder target stage queue sequentially
      QueueService.reorderQueue(targetStage, jobId, targetPos);

      // 7. Record Timeline Transition Event
      TimelineRepository.recordTimelineTransition({
        jobId: jobId,
        processCode: targetStage,
        status: 'STAGE_MOVED',
        technicianId: technicianId,
        stallId: stallId,
        queuePosition: targetPos,
        remark: notes || `Moved to ${targetStage} at position ${targetPos}`,
        createdAt: Utils.formatIsoDate()
      });

      Logger.info(`[DigitalJPCBService] Successfully moved Job '${jobId}' to '${targetStage}' at pos #${targetPos}`);

      return {
        jobId: jobId,
        jobNo: updatedJob.jobNo,
        currentStage: targetStage,
        queuePosition: targetPos,
        technicianId: technicianId,
        stallId: stallId,
        updatedAt: updatedJob.updatedAt,
        message: `Job '${updatedJob.jobNo || jobId}' successfully moved to ${targetStage} (Position #${targetPos})`
      };

    } catch (err) {
      Logger.error(`[DigitalJPCBService] Error during moveJob for '${jobId}': ${err.message}`);
      throw err;
    } finally {
      lock.releaseLock();
    }
  }

  // --- SERVICE DELEGATES ---

  function startProcess(payload) {
    return ProductionService.startProcess(payload);
  }

  function finishProcess(payload) {
    return ProductionService.finishProcess(payload);
  }

  function stopProcess(payload) {
    return ProductionService.stopProcess(payload);
  }

  function resumeProcess(payload) {
    return ProductionService.resumeProcess(payload);
  }

  function requestWaitingPart(payload) {
    return ProductionService.requestWaitingPart(payload);
  }

  function submitQC(payload) {
    return QCService.submitQC(payload);
  }

  function checkDeliveryReadiness(jobId) {
    return ProductionService.checkDeliveryReadiness(jobId);
  }

  return {
    getBoardView: getBoardView,
    getGanttView: getGanttView,
    moveJob: moveJob,
    startProcess: startProcess,
    finishProcess: finishProcess,
    stopProcess: stopProcess,
    resumeProcess: resumeProcess,
    requestWaitingPart: requestWaitingPart,
    submitQC: submitQC,
    checkDeliveryReadiness: checkDeliveryReadiness
  };
})();
