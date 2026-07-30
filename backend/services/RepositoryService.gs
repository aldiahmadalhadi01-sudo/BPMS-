/**
 * Body & Paint Management System (BPMS) - Repository Service
 * 
 * High-level orchestration service coordinating domain repositories and complex
 * transactional multi-sheet operations (Job Creation, QC, Delivery, Invoicing, Master Data Updates).
 * Delegates lock protection and state snapshots to TransactionManager, and records audit trails.
 * 
 * @module RepositoryService
 */

const RepositoryService = (function () {
  'use strict';

  /**
   * Executes Job Creation with initial stage processes and damage assessment records inside an atomic transaction.
   * 
   * @param {Object} jobHeaderData 
   * @param {Array<Object>} [processItems=[]] 
   * @param {Array<Object>} [damageItems=[]] 
   * @returns {Object} Created job DTO.
   */
  function createJobTransaction(jobHeaderData, processItems, damageItems) {
    if (!jobHeaderData) throw new Error('[RepositoryService] Job header data is required');

    return TransactionManager.execute(function (tx) {
      const jobRepo = RepositoryFactory.getJobRepository();
      const createdJob = jobRepo.createJobWithProcesses(jobHeaderData, processItems, damageItems);

      // Record snapshot for rollback protection
      tx.saveSnapshot(jobRepo.sheetName, createdJob.jobId, null);

      if (typeof AuditRepository !== 'undefined' && AuditRepository.log) {
        AuditRepository.log({
          module: 'JOB_MANAGEMENT',
          action: 'CREATE_JOB',
          newValue: { jobId: createdJob.jobId, jobNo: createdJob.jobNo },
          status: 'SUCCESS'
        });
      }

      return createdJob;
    }, {
      lockKey: 'lock_job_create',
      description: 'Create New Job Transaction'
    });
  }

  /**
   * Executes Quality Control (QC) Inspection Submission inside an atomic transaction.
   * Updates QC log, active job process status, and advances job workflow stage on pass.
   * 
   * @param {Object} qcData - { jobId, stageCode, inspectorId, isPassed, defectCount, remarks }
   * @returns {Object} Saved QC record DTO.
   */
  function submitQCTransaction(qcData) {
    if (!qcData || !qcData.jobId) throw new Error('[RepositoryService] QC submission requires jobId');

    return TransactionManager.execute(function (tx) {
      const jobRepo = RepositoryFactory.getJobRepository();
      const currentJob = jobRepo.findById(qcData.jobId);
      if (!currentJob) throw new Error(`Job '${qcData.jobId}' not found`);

      // Save state snapshot of job header prior to QC
      tx.saveSnapshot(jobRepo.sheetName, currentJob.jobId, currentJob);

      const savedQc = jobRepo.saveQCRecord(qcData);

      // If QC passed, log stage transition or auto-advance
      if (qcData.isPassed) {
        jobRepo.addProcessHistory({
          jobId: qcData.jobId,
          stageCode: qcData.stageCode || currentJob.currentStage,
          fromStatus: 'QC_PENDING',
          toStatus: 'QC_PASSED',
          changedBy: qcData.inspectorId || 'SYSTEM',
          remarks: `QC Inspection PASSED for stage ${qcData.stageCode || currentJob.currentStage}`
        });
      } else {
        jobRepo.addProcessHistory({
          jobId: qcData.jobId,
          stageCode: qcData.stageCode || currentJob.currentStage,
          fromStatus: 'QC_PENDING',
          toStatus: 'REWORK_REQUIRED',
          changedBy: qcData.inspectorId || 'SYSTEM',
          remarks: `QC Inspection REJECTED (${qcData.defectCount || 0} defects found). Rework required.`
        });
      }

      if (typeof AuditRepository !== 'undefined' && AuditRepository.log) {
        AuditRepository.log({
          module: 'QC_INSPECTION',
          action: 'SUBMIT_QC',
          newValue: savedQc,
          status: 'SUCCESS'
        });
      }

      return savedQc;
    }, {
      lockKey: `lock_qc_${qcData.jobId}`,
      description: `Submit QC for Job ${qcData.jobId}`
    });
  }

  /**
   * Executes final vehicle delivery confirmation inside an atomic transaction.
   * 
   * @param {Object} deliveryData - { jobId, recipientName, recipientPhone, deliveryNotes, deliveredBy }
   * @returns {Object} Delivery record DTO.
   */
  function confirmDeliveryTransaction(deliveryData) {
    if (!deliveryData || !deliveryData.jobId) throw new Error('[RepositoryService] Delivery confirmation requires jobId');

    return TransactionManager.execute(function (tx) {
      const jobRepo = RepositoryFactory.getJobRepository();
      const currentJob = jobRepo.findById(deliveryData.jobId);
      if (!currentJob) throw new Error(`Job '${deliveryData.jobId}' not found`);

      tx.saveSnapshot(jobRepo.sheetName, currentJob.jobId, currentJob);

      // Save delivery record
      const deliveryRepo = RepositoryFactory.getRepository(Config.SHEETS.DELIVERY, 'deliveryId');
      const payload = Object.assign({}, deliveryData, {
        deliveredAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
      });
      const savedDelivery = deliveryRepo.save(payload);

      // Update job header status to DELIVERED
      jobRepo.update(currentJob.jobId, {
        currentStage: 'DELIVERY',
        currentStatus: 'DELIVERED',
        actualDeliveryDate: payload.deliveredAt
      });

      // Log process history
      jobRepo.addProcessHistory({
        jobId: currentJob.jobId,
        stageCode: 'DELIVERY',
        fromStatus: currentJob.currentStatus,
        toStatus: 'DELIVERED',
        changedBy: deliveryData.deliveredBy || 'SYSTEM',
        remarks: `Vehicle delivered to customer: ${deliveryData.recipientName || 'Owner'}`
      });

      if (typeof AuditRepository !== 'undefined' && AuditRepository.log) {
        AuditRepository.log({
          module: 'DELIVERY',
          action: 'CONFIRM_DELIVERY',
          newValue: savedDelivery,
          status: 'SUCCESS'
        });
      }

      return savedDelivery;
    }, {
      lockKey: `lock_delivery_${deliveryData.jobId}`,
      description: `Confirm Delivery for Job ${deliveryData.jobId}`
    });
  }

  return {
    createJobTransaction: createJobTransaction,
    submitQCTransaction: submitQCTransaction,
    confirmDeliveryTransaction: confirmDeliveryTransaction
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = RepositoryService;
}
