/**
 * Body & Paint Management System (BPMS) - QC Service
 * 
 * Manages Quality Control (QC) gateway inspections, Zero-Defect Gateway enforcement (BR-QC-001),
 * defect photo requirements (BR-QC-002), and rework loop attribution back to original technician (BR-QC-003).
 * 
 * @module QCService
 */

const QCService = (function () {
  'use strict';

  const processRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS, 'processId');
  const headerRepo = BaseRepository.create(Config.SHEETS.JOB_HEADER, 'jobId');
  const historyRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS_HISTORY, 'historyId');

  /**
   * Submits a Quality Control inspection checklist for a job stage.
   * Enforces BR-QC-001 (Zero-Defect Gateway), BR-QC-002 (Defect Photo), and BR-QC-003 (Rework Routing).
   * 
   * @param {Object} qcPayload - { jobId, stageCode, inspectorId, checklistItems: [...] }
   * @returns {Object} Inspection result summary.
   */
  function submitQC(qcPayload) {
    // 1. Validate payload structure
    const errors = JPCBValidator.validateQCSubmit(qcPayload);
    if (errors && errors.length > 0) {
      throw new Error(`QC validation failed: ${errors.map(e => e.message).join('; ')}`);
    }

    const jobId = qcPayload.jobId;
    const stageCode = String(qcPayload.stageCode).toUpperCase();
    const inspectorId = qcPayload.inspectorId;
    const items = qcPayload.checklistItems || [];

    const job = headerRepo.findById(jobId);
    if (!job) throw new Error(`Job '${jobId}' not found for QC inspection`);

    const process = processRepo.findOne(p => p.jobId == jobId && String(p.processCode).toUpperCase() === stageCode);
    if (!process) throw new Error(`Process record for stage '${stageCode}' not found on job '${jobId}'`);

    // 2. Evaluate Pass / Fail state across checklist items
    const defects = items.filter(i => i.passed === false);
    const isPassed = defects.length === 0;
    const nowIso = Utils.formatIsoDate();

    if (isPassed) {
      // --- PASSED QC GATE ---
      processRepo.update(process.processId, {
        qcStatus: JPCBStatus.QC_STATUS.PASSED,
        inspectorId: inspectorId,
        qcInspectedAt: nowIso,
        statusId: 'STAGE_COMPLETED',
        updatedAt: nowIso
      });

      // Log success transition in history
      historyRepo.save({
        jobId: jobId,
        processCode: stageCode,
        status: 'QC_PASSED',
        inspectorId: inspectorId,
        remark: 'Stage Quality Control passed zero-defect inspection',
        createdAt: nowIso
      });

      Logger.info(`[QCService] QC Passed for Job '${jobId}' at stage '${stageCode}' by Inspector '${inspectorId}'`);

      return {
        success: true,
        passed: true,
        qcStatus: JPCBStatus.QC_STATUS.PASSED,
        message: `Quality Control passed for stage '${stageCode}'. Job is clear to advance.`
      };

    } else {
      // --- FAILED QC GATE (REWORK LOOP per BR-QC-003) ---
      // Enforce BR-QC-002 photo/notes validation
      defects.forEach((d, idx) => {
        if (!d.photoUrl && !d.defectNotes && !d.notes) {
          throw new Error(`Defect item '${d.itemCode || idx + 1}' requires a defect photo or description per BR-QC-002`);
        }
      });

      const currentReworkCount = Number(process.reworkCount || job.reworkCount || 0) + 1;
      const originatingTechId = process.technicianId || 'UNASSIGNED';

      // Update Process record with Failure & Rework flag
      processRepo.update(process.processId, {
        qcStatus: JPCBStatus.QC_STATUS.FAILED,
        inspectorId: inspectorId,
        qcInspectedAt: nowIso,
        reworkCount: currentReworkCount,
        statusId: 'QC_FAILED',
        updatedAt: nowIso
      });

      // Update Job Header with Rework count & routing back to origin stage
      headerRepo.update(jobId, {
        reworkCount: currentReworkCount,
        priorityLevel: JPCBStatus.PRIORITY.REWORK, // Elevate priority to REWORK (Level 2)
        currentStage: stageCode,
        statusId: 'ON_HOLD',
        updatedAt: nowIso
      });

      // Insert card into head of queue for rework priority
      QueueService.insertWithPriority(stageCode, jobId, JPCBStatus.PRIORITY.REWORK);

      // Log Rework Incident in History for Technician Attribution
      historyRepo.save({
        jobId: jobId,
        processCode: stageCode,
        status: 'QC_FAILED_REWORK',
        inspectorId: inspectorId,
        attributedTechnicianId: originatingTechId,
        reworkCount: currentReworkCount,
        defectCount: defects.length,
        defectDetails: JSON.stringify(defects),
        remark: `QC failed at stage '${stageCode}'. Routed back to technician '${originatingTechId}' for rework #${currentReworkCount}.`,
        createdAt: nowIso
      });

      Logger.warn(`[QCService] QC Failed for Job '${jobId}' at stage '${stageCode}'. Triggered rework #${currentReworkCount} for tech '${originatingTechId}'`);

      return {
        success: false,
        passed: false,
        qcStatus: JPCBStatus.QC_STATUS.FAILED,
        reworkStage: stageCode,
        reworkCount: currentReworkCount,
        attributedTechnicianId: originatingTechId,
        defects: defects,
        message: `Quality Control failed with ${defects.length} defect(s). Job returned to stage '${stageCode}' for rework.`
      };
    }
  }

  /**
   * Verifies Zero-Defect Gateway rule per BR-QC-001 before allowing job card to advance.
   * Ensures previous stage in repair sequence has passed QC without open defects.
   * 
   * @param {string} jobId 
   * @param {string} targetStageCode 
   * @returns {Object} { isValid: boolean, message: string|null }
   */
  function verifyGatewayPassed(jobId, targetStageCode) {
    if (!jobId || !targetStageCode) return { isValid: true, message: null };

    const targetStage = String(targetStageCode).toUpperCase();
    const seq = JPCBStatus.STAGE_SEQUENCE;
    const targetIdx = seq.indexOf(targetStage);

    // Buffer stage (idx 0 or 1) has no preceding gateway
    if (targetIdx <= 1) {
      return { isValid: true, message: null };
    }

    const previousStage = seq[targetIdx - 1];
    const prevProcess = processRepo.findOne(p => p.jobId == jobId && String(p.processCode).toUpperCase() === previousStage);

    if (!prevProcess) {
      return {
        isValid: false,
        message: `Cannot advance to '${targetStage}'. Previous stage '${previousStage}' has not been recorded (BR-QC-001).`
      };
    }

    // Check if preceding stage passed QC or was completed cleanly
    if (prevProcess.qcStatus === JPCBStatus.QC_STATUS.FAILED) {
      return {
        isValid: false,
        message: `Zero-Defect Gateway Blocked: Preceding stage '${previousStage}' failed Quality Control and requires rework (BR-QC-001).`
      };
    }

    if (prevProcess.qcStatus === JPCBStatus.QC_STATUS.PENDING && prevProcess.requiresQC === true) {
      return {
        isValid: false,
        message: `Zero-Defect Gateway Blocked: Preceding stage '${previousStage}' is pending mandatory QC inspection approval (BR-QC-001).`
      };
    }

    return { isValid: true, message: null };
  }

  /**
   * Retrieves inspection checklist status for a job stage.
   * 
   * @param {string} jobId 
   * @param {string} stageCode 
   * @returns {Object} QC status details.
   */
  function getQCStatus(jobId, stageCode) {
    if (!jobId || !stageCode) return null;
    const cleanStage = String(stageCode).toUpperCase();
    const process = processRepo.findOne(p => p.jobId == jobId && String(p.processCode).toUpperCase() === cleanStage);

    if (!process) return { qcStatus: 'NOT_STARTED', stageCode: cleanStage };

    return {
      jobId: jobId,
      stageCode: cleanStage,
      qcStatus: process.qcStatus || 'PENDING',
      inspectorId: process.inspectorId || null,
      qcInspectedAt: process.qcInspectedAt || null,
      reworkCount: Number(process.reworkCount || 0)
    };
  }

  return {
    submitQC: submitQC,
    verifyGatewayPassed: verifyGatewayPassed,
    getQCStatus: getQCStatus
  };
})();
