/**
 * Body & Paint Management System (BPMS) - Job Repository
 * 
 * Central Repository managing Job Headers (JOB_HEADER), Job Processes (JOB_PROCESS),
 * Process History (JOB_PROCESS_HISTORY), Damage Assessments (JOB_DAMAGE), Photos (JOB_PHOTO),
 * Documents (JOB_DOCUMENT), QC Inspection Logs (JOB_QC), Job Pause/Hold Logs (JOB_STOP),
 * and Final Vehicle Deliveries (DELIVERY).
 * 
 * @module JobRepository
 */

const JobRepository = (function () {
  'use strict';

  // Instantiate Repositories for all Job-related database sheets
  const headerRepo = BaseRepository.create(Config.SHEETS.JOB_HEADER, 'jobId');
  const processRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS, 'jobProcessId');
  const historyRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS_HISTORY, 'historyId');
  const damageRepo = BaseRepository.create(Config.SHEETS.JOB_DAMAGE, 'damageId');
  const photoRepo = BaseRepository.create(Config.SHEETS.JOB_PHOTO, 'photoId');
  const docRepo = BaseRepository.create(Config.SHEETS.JOB_DOCUMENT, 'documentId');
  const qcRepo = BaseRepository.create(Config.SHEETS.JOB_QC, 'qcId');
  const stopRepo = BaseRepository.create(Config.SHEETS.JOB_STOP, 'stopId');
  const deliveryRepo = BaseRepository.create(Config.SHEETS.DELIVERY, 'deliveryId');

  /**
   * Finds a Job Header record by unique Job Number (e.g. 'JOB-2026-0042').
   * 
   * @param {string} jobNo - Target Job Number.
   * @returns {Object|null} Matching Job Header record or null.
   */
  function findByJobNo(jobNo) {
    if (!jobNo) return null;
    const cleanNo = String(jobNo).trim().toUpperCase();
    return headerRepo.findOne(j => j.jobNo && String(j.jobNo).trim().toUpperCase() === cleanNo);
  }

  /**
   * Retrieves all active jobs currently in workshop pipeline (excluding DELIVERED or CANCELLED).
   * 
   * @param {Object} [filters] - { saUserId, vendorId, stageCode, priority }
   * @returns {Array<Object>} List of active job headers.
   */
  function findActiveJobs(filters) {
    const f = filters || {};
    const inactiveStatuses = ['DELIVERED', 'CANCELLED', 'CLOSED'];

    return headerRepo.readAll().filter(job => {
      if (job.isDeleted === true) return false;
      
      const status = String(job.currentStatus || job.status || '').toUpperCase();
      if (inactiveStatuses.indexOf(status) !== -1) return false;

      if (f.saUserId && job.saUserId != f.saUserId) return false;
      if (f.vendorId && job.vendorId != f.vendorId) return false;
      if (f.stageCode && String(job.currentStage).toUpperCase() !== String(f.stageCode).toUpperCase()) return false;
      if (f.priority && String(job.priority).toUpperCase() !== String(f.priority).toUpperCase()) return false;

      return true;
    });
  }

  /**
   * Retrieves all jobs currently located at a specific workshop stage (e.g. 'PAINTING').
   * 
   * @param {string} stageCode - Workflow stage code string.
   * @returns {Array<Object>}
   */
  function findJobsByStage(stageCode) {
    if (!stageCode) return [];
    const cleanStage = String(stageCode).trim().toUpperCase();
    return headerRepo.readAll().filter(j => {
      return j.isDeleted !== true && String(j.currentStage).toUpperCase() === cleanStage;
    });
  }

  /**
   * Retrieves jobs currently assigned to a specific technician ID in JOB_PROCESS.
   * 
   * @param {string} technicianId - User ID of technician.
   * @returns {Array<Object>} Array of Job Header entities.
   */
  function findJobsByTechnician(technicianId) {
    if (!technicianId) return [];
    
    // Find active job process records assigned to technician
    const activeProcesses = processRepo.readAll().filter(p => {
      return p.technicianId == technicianId && p.status !== 'COMPLETED' && p.status !== 'CANCELLED';
    });

    if (activeProcesses.length === 0) return [];

    const jobIds = activeProcesses.map(p => p.jobId);
    return headerRepo.readAll().filter(j => jobIds.indexOf(j.jobId) !== -1 && j.isDeleted !== true);
  }

  /**
   * Retrieves full 360-degree Job Aggregate DTO joining all associated child tables.
   * Why: Serves complete job details to SA Dashboard, Digital JPCB, and Mobile Tech apps in 1 call.
   * 
   * @param {string} jobId - Target Job ID.
   * @returns {Object|null} Complete Job Aggregate object or null.
   */
  function getJobDetails(jobId) {
    if (!jobId) return null;
    const header = headerRepo.findById(jobId);
    if (!header) return null;

    const processes = processRepo.readAll().filter(p => p.jobId == jobId);
    const history = historyRepo.readAll().filter(h => h.jobId == jobId)
      .sort((a, b) => new Date(b.changedAt || b.createdAt) - new Date(a.changedAt || a.createdAt));
    const damages = damageRepo.readAll().filter(d => d.jobId == jobId);
    const photos = photoRepo.readAll().filter(p => p.jobId == jobId);
    const documents = docRepo.readAll().filter(d => d.jobId == jobId);
    const qcRecords = qcRepo.readAll().filter(q => q.jobId == jobId);
    const stopLogs = stopRepo.readAll().filter(s => s.jobId == jobId);
    const delivery = deliveryRepo.findOne(d => d.jobId == jobId);

    // Compute active SLA percentage
    const slaPercentage = Utils.calculateSlaPercentage(
      header.intakeDate || header.createdAt,
      header.promisedDeliveryDate,
      new Date()
    );

    return {
      header: header,
      processes: processes,
      history: history,
      damages: damages,
      photos: photos,
      documents: documents,
      qcRecords: qcRecords,
      stopLogs: stopLogs,
      delivery: delivery,
      slaPercentage: slaPercentage
    };
  }

  /**
   * Creates a new Job Header along with initial Job Process and Damage Assessment records.
   * 
   * @param {Object} jobHeaderData - Job Header DTO.
   * @param {Array<Object>} [processItems=[]] - Initial stage process items.
   * @param {Array<Object>} [damageItems=[]] - Initial panel damage items.
   * @returns {Object} Created Job Header record.
   */
  function createJobWithProcesses(jobHeaderData, processItems, damageItems) {
    if (!jobHeaderData) throw new Error('[JobRepository] Job Header data required');
    const headerData = Utils.deepClone(jobHeaderData);

    // Generate Job Number if missing (e.g. JOB-2026-0001)
    if (!headerData.jobNo) {
      const year = new Date().getFullYear();
      const countCurrent = headerRepo.count() + 1;
      const seq = String(countCurrent).padStart(4, '0');
      headerData.jobNo = `JOB-${year}-${seq}`;
    }

    headerData.currentStage = headerData.currentStage || 'INTAKE';
    headerData.currentStatus = headerData.currentStatus || 'IN_PROGRESS';
    headerData.isDeleted = false;

    // Save Header
    const createdHeader = headerRepo.save(headerData);
    const jobId = createdHeader.jobId;

    // Save initial processes
    if (processItems && Array.isArray(processItems) && processItems.length > 0) {
      const processesToSave = processItems.map(p => {
        const item = Utils.deepClone(p);
        item.jobId = jobId;
        item.status = item.status || 'PENDING';
        return item;
      });
      processRepo.batchSave(processesToSave);
    }

    // Save initial damage items
    if (damageItems && Array.isArray(damageItems) && damageItems.length > 0) {
      const damagesToSave = damageItems.map(d => {
        const item = Utils.deepClone(d);
        item.jobId = jobId;
        return item;
      });
      damageRepo.batchSave(damagesToSave);
    }

    // Log initial history entry
    addProcessHistory({
      jobId: jobId,
      stageCode: createdHeader.currentStage,
      fromStatus: 'NEW',
      toStatus: createdHeader.currentStatus,
      changedBy: createdHeader.saUserId || 'SYSTEM',
      remarks: 'Job intake registered successfully'
    });

    Logger.info(`[JobRepository] Created Job '${createdHeader.jobNo}' (${jobId})`);
    return createdHeader;
  }

  /**
   * Updates current workflow stage & status of a Job Header and logs transition history.
   * 
   * @param {string} jobId - Target Job ID.
   * @param {string} stageCode - New stage code (e.g. 'PAINTING').
   * @param {string} [status="IN_PROGRESS"] - New status string.
   * @param {string} [actorId="SYSTEM"] - User ID performing stage change.
   * @param {string} [remarks=""] - Optional transition remarks.
   * @returns {Object|null} Updated Job Header object.
   */
  function updateStage(jobId, stageCode, status, actorId, remarks) {
    if (!jobId || !stageCode) return null;
    const existingJob = headerRepo.findById(jobId);
    if (!existingJob) return null;

    const fromStage = existingJob.currentStage;
    const fromStatus = existingJob.currentStatus;
    const newStatus = status || 'IN_PROGRESS';

    const updated = headerRepo.update(jobId, {
      currentStage: stageCode,
      currentStatus: newStatus,
      updatedAt: Utils.formatIsoDate()
    });

    // Log process history entry
    addProcessHistory({
      jobId: jobId,
      stageCode: stageCode,
      fromStage: fromStage,
      toStage: stageCode,
      fromStatus: fromStatus,
      toStatus: newStatus,
      changedBy: actorId || 'SYSTEM',
      remarks: remarks || `Stage advanced from ${fromStage} to ${stageCode}`
    });

    Logger.info(`[JobRepository] Advanced Job '${jobId}' from ${fromStage} to ${stageCode}`);
    return updated;
  }

  /**
   * Logs a stage transition or state update entry into JOB_PROCESS_HISTORY.
   * 
   * @param {Object} historyData 
   * @returns {Object} Created history record.
   */
  function addProcessHistory(historyData) {
    if (!historyData || !historyData.jobId) return null;
    const data = Utils.deepClone(historyData);
    data.changedAt = data.changedAt || Utils.formatIsoDate();
    return historyRepo.save(data);
  }

  /**
   * Saves Quality Control (QC) inspection result for a job stage.
   * 
   * @param {Object} qcData - { jobId, stageCode, inspectorId, isPassed, defectCount, remarks }
   * @returns {Object} Created QC record.
   */
  function saveQCRecord(qcData) {
    if (!qcData || !qcData.jobId) throw new Error('[JobRepository] QC data requires jobId');
    const data = Utils.deepClone(qcData);
    data.inspectedAt = data.inspectedAt || Utils.formatIsoDate();
    
    const savedQc = qcRepo.save(data);

    // Also update QC status in active job process if matching stage
    if (data.stageCode) {
      const activeProcess = processRepo.findOne(p => p.jobId == data.jobId && p.stageCode == data.stageCode);
      if (activeProcess) {
        processRepo.update(activeProcess.jobProcessId, {
          qcStatus: data.isPassed ? 'PASSED' : 'REJECTED'
        });
      }
    }

    return savedQc;
  }

  /**
   * Records a job stop / hold event into JOB_STOP table.
   * 
   * @param {Object} stopData - { jobId, stageCode, reason, stoppedBy, remarks }
   * @returns {Object} Created stop record.
   */
  function recordJobStop(stopData) {
    if (!stopData || !stopData.jobId) throw new Error('[JobRepository] Stop data requires jobId');
    const data = Utils.deepClone(stopData);
    data.stoppedAt = data.stoppedAt || Utils.formatIsoDate();
    data.status = 'ACTIVE_STOP';

    const savedStop = stopRepo.save(data);

    // Set job header status to ON_HOLD
    headerRepo.update(data.jobId, {
      currentStatus: 'ON_HOLD'
    });

    return savedStop;
  }

  /**
   * Resumes a paused/held job, calculating total pause duration in hours.
   * 
   * @param {string} jobId - Target Job ID.
   * @param {string} [resumedBy="SYSTEM"] - User ID resuming the job.
   * @returns {boolean} True if successfully resumed.
   */
  function resumeJob(jobId, resumedBy) {
    if (!jobId) return false;
    const activeStop = stopRepo.findOne(s => s.jobId == jobId && s.status === 'ACTIVE_STOP');
    if (!activeStop) return false;

    const now = new Date();
    const durationHours = Utils.calculateDurationHours(activeStop.stoppedAt, now);

    stopRepo.update(activeStop.stopId, {
      status: 'RESOLVED',
      resumedAt: Utils.formatIsoDate(now),
      resumedBy: resumedBy || 'SYSTEM',
      durationHours: durationHours
    });

    // Restore job status to IN_PROGRESS
    headerRepo.update(jobId, {
      currentStatus: 'IN_PROGRESS'
    });

    Logger.info(`[JobRepository] Resumed job '${jobId}' after ${durationHours} hours on hold`);
    return true;
  }

  return {
    // Base Header Delegations
    findAll: headerRepo.findAll,
    findById: headerRepo.findById,
    findOne: headerRepo.findOne,
    save: headerRepo.save,
    update: headerRepo.update,
    remove: headerRepo.remove,
    count: headerRepo.count,
    clearCache: headerRepo.clearCache,

    // Custom Job Domain Methods
    findByJobNo: findByJobNo,
    findActiveJobs: findActiveJobs,
    findJobsByStage: findJobsByStage,
    findJobsByTechnician: findJobsByTechnician,
    getJobDetails: getJobDetails,
    createJobWithProcesses: createJobWithProcesses,
    updateStage: updateStage,
    addProcessHistory: addProcessHistory,
    saveQCRecord: saveQCRecord,
    recordJobStop: recordJobStop,
    resumeJob: resumeJob
  };
})();
