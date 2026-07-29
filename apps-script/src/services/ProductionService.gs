/**
 * Body & Paint Management System (BPMS) - Production Service
 * 
 * Executes physical repair stage execution lifecycles: Tapping Start/Finish, Job Stop holds
 * (WAITING_PARTS, WAITING_INSURANCE), Resume SLA clock, Waiting Parts requisition, and
 * Delivery Readiness gate pass validation (BR-DL-001..003).
 * 
 * @module ProductionService
 */

const ProductionService = (function () {
  'use strict';

  const headerRepo = BaseRepository.create(Config.SHEETS.JOB_HEADER, 'jobId');
  const processRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS, 'processId');
  const stopRepo = BaseRepository.create(Config.SHEETS.JOB_STOP, 'stopId');
  const historyRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS_HISTORY, 'historyId');

  /**
   * Starts process execution for a repair stage (Technician tap "START STAGE").
   * 
   * @param {Object} payload - { jobId, processCode, technicianId, stallId, photoBeforeUrl }
   * @returns {Object} Updated process record.
   */
  function startProcess(payload) {
    const errors = JPCBValidator.validateStartProcess(payload);
    if (errors && errors.length > 0) {
      throw new Error(`Start process validation failed: ${errors.map(e => e.message).join('; ')}`);
    }

    const jobId = payload.jobId;
    const processCode = String(payload.processCode).toUpperCase();
    const techId = payload.technicianId;
    const stallId = payload.stallId;

    // 1. Check stall capacity & compatibility
    const stallValidation = QueueService.validateStallAllocation(stallId, processCode);
    if (!stallValidation.isValid) {
      throw new Error(stallValidation.message);
    }

    const nowIso = Utils.formatIsoDate();

    // 2. Find or create stage process record
    let process = processRepo.findOne(p => p.jobId == jobId && String(p.processCode).toUpperCase() === processCode);

    if (process) {
      process = processRepo.update(process.processId, {
        technicianId: techId,
        stallId: stallId,
        startAt: process.startAt || nowIso,
        statusId: JPCBStatus.STAGE_STATUS.IN_PROGRESS,
        isCurrent: true,
        photoBeforeUrl: payload.photoBeforeUrl || process.photoBeforeUrl || null,
        updatedAt: nowIso
      });
    } else {
      process = processRepo.save({
        jobId: jobId,
        processCode: processCode,
        technicianId: techId,
        stallId: stallId,
        startAt: nowIso,
        statusId: JPCBStatus.STAGE_STATUS.IN_PROGRESS,
        isCurrent: true,
        isCompleted: false,
        photoBeforeUrl: payload.photoBeforeUrl || null,
        createdAt: nowIso,
        updatedAt: nowIso
      });
    }

    // 3. Update Job Header status
    headerRepo.update(jobId, {
      currentStage: processCode,
      currentProcessId: processCode,
      statusId: JPCBStatus.JOB_STATUS.IN_PROGRESS,
      updatedAt: nowIso
    });

    // 4. Log history event
    historyRepo.save({
      jobId: jobId,
      processCode: processCode,
      status: 'PROCESS_STARTED',
      technicianId: techId,
      stallId: stallId,
      createdAt: nowIso
    });

    Logger.info(`[ProductionService] Started process '${processCode}' for Job '${jobId}' with Tech '${techId}' in Stall '${stallId}'`);
    return process;
  }

  /**
   * Finishes stage execution and advances job to next stage or QC gateway.
   * 
   * @param {Object} payload - { jobId, processCode, finishBy, photoAfterUrl, remark }
   * @returns {Object} { process: Object, nextStage: string|null, requiresQC: boolean }
   */
  function finishProcess(payload) {
    const errors = JPCBValidator.validateFinishProcess(payload);
    if (errors && errors.length > 0) {
      throw new Error(`Finish process validation failed: ${errors.map(e => e.message).join('; ')}`);
    }

    const jobId = payload.jobId;
    const processCode = String(payload.processCode).toUpperCase();
    const finishBy = payload.finishBy;
    const nowIso = Utils.formatIsoDate();

    const process = processRepo.findOne(p => p.jobId == jobId && String(p.processCode).toUpperCase() === processCode);
    if (!process) throw new Error(`Process record for '${processCode}' not found on job '${jobId}'`);

    const startAt = process.startAt || process.createdAt || nowIso;
    const durationHours = Utils.calculateDurationHours(startAt, nowIso);

    // Update Process Record as Completed / QC Pending
    const updatedProcess = processRepo.update(process.processId, {
      finishAt: nowIso,
      actualDuration: durationHours,
      isCompleted: true,
      statusId: JPCBStatus.STAGE_STATUS.COMPLETED,
      photoAfterUrl: payload.photoAfterUrl || process.photoAfterUrl || null,
      remark: payload.remark || process.remark || null,
      updatedAt: nowIso
    });

    // Log finish event
    historyRepo.save({
      jobId: jobId,
      processCode: processCode,
      status: 'PROCESS_FINISHED',
      technicianId: finishBy,
      durationHours: durationHours,
      createdAt: nowIso
    });

    // Determine Next Stage in Sequence
    const seq = JPCBStatus.STAGE_SEQUENCE;
    const currentIdx = seq.indexOf(processCode);
    let nextStage = null;

    if (currentIdx !== -1 && currentIdx < seq.length - 1) {
      nextStage = seq[currentIdx + 1];
      // Automatically position card in next stage queue
      DigitalJPCBRepository.updateJobStageAndPosition(jobId, nextStage, 99, finishBy, null, `Advanced from ${processCode}`);
    } else {
      // Reached final stage
      headerRepo.update(jobId, {
        statusId: JPCBStatus.JOB_STATUS.COMPLETED,
        updatedAt: nowIso
      });
    }

    Logger.info(`[ProductionService] Finished stage '${processCode}' for Job '${jobId}' in ${durationHours}h. Next stage: '${nextStage}'`);

    return {
      process: updatedProcess,
      nextStage: nextStage,
      requiresQC: processCode !== JPCBStatus.STAGES.DELIVERY
    };
  }

  /**
   * Pauses job execution and pauses SLA timer (Job Stop / Hold).
   * 
   * @param {Object} payload - { jobId, processCode, stopReasonCode, description }
   * @returns {Object} Active stop record.
   */
  function stopProcess(payload) {
    const errors = JPCBValidator.validateStopProcess(payload);
    if (errors && errors.length > 0) {
      throw new Error(`Stop process validation failed: ${errors.map(e => e.message).join('; ')}`);
    }

    const jobId = payload.jobId;
    const stopReason = String(payload.stopReasonCode).toUpperCase();
    const description = payload.description;
    const nowIso = Utils.formatIsoDate();

    // 1. Create Job Stop Record
    const stopRecord = stopRepo.save({
      jobId: jobId,
      stopReason: stopReason,
      description: description,
      startAt: nowIso,
      status: 'ACTIVE_STOP',
      createdAt: nowIso,
      updatedAt: nowIso
    });

    // 2. Update Job Header & Active Process to ON_HOLD
    headerRepo.update(jobId, {
      statusId: JPCBStatus.JOB_STATUS.ON_HOLD,
      updatedAt: nowIso
    });

    const activeProcess = processRepo.findOne(p => p.jobId == jobId && p.isCurrent === true);
    if (activeProcess) {
      processRepo.update(activeProcess.processId, {
        statusId: JPCBStatus.STAGE_STATUS.ON_HOLD,
        updatedAt: nowIso
      });
    }

    // 3. Log History Event
    historyRepo.save({
      jobId: jobId,
      processCode: activeProcess ? activeProcess.processCode : 'UNKNOWN',
      status: 'JOB_STOPPED',
      stopReason: stopReason,
      remark: description,
      createdAt: nowIso
    });

    Logger.warn(`[ProductionService] Job '${jobId}' STOPPED. Reason: '${stopReason}'. Description: ${description}`);
    return stopRecord;
  }

  /**
   * Resumes a paused job and calculates total stopped hold hours.
   * 
   * @param {Object} payload - { jobId, resumedBy }
   * @returns {Object} Resolved stop record.
   */
  function resumeProcess(payload) {
    const errors = JPCBValidator.validateResumeProcess(payload);
    if (errors && errors.length > 0) {
      throw new Error(`Resume process validation failed: ${errors.map(e => e.message).join('; ')}`);
    }

    const jobId = payload.jobId;
    const resumedBy = payload.resumedBy;
    const nowIso = Utils.formatIsoDate();

    // 1. Find active stop record
    const activeStop = stopRepo.findOne(s => s.jobId == jobId && (s.status === 'ACTIVE_STOP' || !s.resolvedAt));
    if (!activeStop) {
      throw new Error(`No active Job Stop record found for job '${jobId}' to resume.`);
    }

    const startAt = activeStop.startAt || activeStop.createdAt;
    const stoppedHours = Utils.calculateDurationHours(startAt, nowIso);

    // Resolve Stop Record
    const resolvedStop = stopRepo.update(activeStop.stopId, {
      resolvedAt: nowIso,
      resolvedBy: resumedBy,
      stoppedHours: Number(stoppedHours.toFixed(2)),
      status: 'RESOLVED',
      updatedAt: nowIso
    });

    // Restore Job Header & Active Process status
    headerRepo.update(jobId, {
      statusId: JPCBStatus.JOB_STATUS.IN_PROGRESS,
      updatedAt: nowIso
    });

    const activeProcess = processRepo.findOne(p => p.jobId == jobId && p.isCurrent === true);
    if (activeProcess) {
      processRepo.update(activeProcess.processId, {
        statusId: JPCBStatus.STAGE_STATUS.IN_PROGRESS,
        updatedAt: nowIso
      });
    }

    // Log History Event
    historyRepo.save({
      jobId: jobId,
      processCode: activeProcess ? activeProcess.processCode : 'UNKNOWN',
      status: 'JOB_RESUMED',
      technicianId: resumedBy,
      stoppedHours: Number(stoppedHours.toFixed(2)),
      createdAt: nowIso
    });

    Logger.info(`[ProductionService] Resumed Job '${jobId}'. Total pause duration: ${stoppedHours}h`);
    return resolvedStop;
  }

  /**
   * Handles parts requisition requests and auto-triggers WAITING_PARTS stop if item is unavailable.
   * 
   * @param {Object} payload - { jobId, partNumber, partName, quantity, supplierId }
   * @returns {Object} Part request summary.
   */
  function requestWaitingPart(payload) {
    const errors = JPCBValidator.validateWaitingPart(payload);
    if (errors && errors.length > 0) {
      throw new Error(`Waiting part validation failed: ${errors.map(e => e.message).join('; ')}`);
    }

    const jobId = payload.jobId;
    const nowIso = Utils.formatIsoDate();

    // Save part requisition details
    const partRepo = BaseRepository.create(Config.SHEETS.JOB_PART, 'partId');
    const savedPart = partRepo.save({
      jobId: jobId,
      partNumber: payload.partNumber,
      partName: payload.partName,
      quantity: Number(payload.quantity || 1),
      status: 'REQUESTED',
      createdAt: nowIso,
      updatedAt: nowIso
    });

    // Auto-trigger Job Stop for WAITING_PARTS
    const stopRecord = stopProcess({
      jobId: jobId,
      stopReasonCode: JPCBStatus.STOP_REASON.WAITING_PARTS,
      description: `Waiting for part: ${payload.partName} (${payload.partNumber}) x${payload.quantity}`
    });

    return {
      part: savedPart,
      stopRecord: stopRecord,
      message: `Part '${payload.partName}' requested. Job placed on hold under WAITING_PARTS.`
    };
  }

  /**
   * Checks delivery readiness and handover gate pass criteria (BR-DL-001..003).
   * 
   * @param {string} jobId 
   * @returns {Object} { isReady: boolean, checks: Object, gatePassNo: string|null }
   */
  function checkDeliveryReadiness(jobId) {
    if (!jobId) throw new Error('[ProductionService] jobId required for delivery check');

    const job = headerRepo.findById(jobId);
    if (!job) throw new Error(`Job '${jobId}' not found`);

    const processes = processRepo.readAll().filter(p => p.jobId == jobId);
    const finalQcProcess = processes.find(p => String(p.processCode).toUpperCase() === JPCBStatus.STAGES.FINAL_QC);

    const finalQcPassed = finalQcProcess ? finalQcProcess.qcStatus === JPCBStatus.QC_STATUS.PASSED || finalQcProcess.isCompleted === true : false;
    const paymentCleared = job.paymentStatus === 'PAID' || job.claimType === 'INSURANCE' || job.guaranteeLetterReceived === true;
    const noActiveStop = !stopRepo.findOne(s => s.jobId == jobId && s.status === 'ACTIVE_STOP');

    const isReady = finalQcPassed && paymentCleared && noActiveStop;
    let gatePassNo = null;

    if (isReady) {
      gatePassNo = `GP-${job.jobNo || jobId}-${Utils.formatDateShort(new Date())}`;
    }

    return {
      jobId: jobId,
      isReady: isReady,
      checks: {
        finalQcPassed: finalQcPassed,
        paymentCleared: paymentCleared,
        noActiveStop: noActiveStop
      },
      gatePassNo: gatePassNo,
      message: isReady ? 'Vehicle is cleared for delivery and handover.' : 'Delivery pending unresolved requirements.'
    };
  }

  return {
    startProcess: startProcess,
    finishProcess: finishProcess,
    stopProcess: stopProcess,
    resumeProcess: resumeProcess,
    requestWaitingPart: requestWaitingPart,
    checkDeliveryReadiness: checkDeliveryReadiness
  };
})();
