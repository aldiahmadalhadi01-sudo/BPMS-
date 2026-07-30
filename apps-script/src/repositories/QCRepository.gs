/**
 * Body & Paint Management System (BPMS) - Quality Control Repository
 * 
 * Manages QC inspection logs, defect records, and inspector sign-offs in JOB_QC sheet.
 * Extends BaseRepository with domain-specific QC operations.
 * 
 * @module QCRepository
 */

const QCRepository = (function () {
  'use strict';

  const sheetName = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.JOB_QC : 'JOB_QC';

  const qcRepo = BaseRepository.create(sheetName, 'qcId', {
    cacheTtlSeconds: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.CACHE_TTL.TRANSACTIONAL : 120
  });

  /**
   * Retrieves all QC inspection records for a given job.
   * 
   * @param {string} jobId 
   * @returns {Array<Object>}
   */
  function findByJobId(jobId) {
    if (!jobId) return [];
    return qcRepo.readAll().filter(r => r.jobId == jobId && r.isDeleted !== true);
  }

  /**
   * Retrieves failed/rejected QC inspection defect records for a given job.
   * 
   * @param {string} jobId 
   * @returns {Array<Object>}
   */
  function findDefectsByJobId(jobId) {
    return findByJobId(jobId).filter(r => r.isPassed === false || r.isPassed === 'FALSE' || r.isPassed === 0 || r.defectCount > 0);
  }

  /**
   * Saves or updates a QC inspection log entry.
   * 
   * @param {Object} qcPayload - { jobId, stageCode, inspectorId, isPassed, defectCount, defectItems, remarks }
   * @returns {Object} Saved QC record.
   */
  function saveQCInspection(qcPayload) {
    if (!qcPayload || !qcPayload.jobId) throw new Error('[QCRepository] qcPayload requires jobId');
    
    const record = Object.assign({}, qcPayload, {
      inspectedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    });

    return qcRepo.save(record);
  }

  return {
    // Base method delegations
    sheetName: qcRepo.sheetName,
    primaryKey: qcRepo.primaryKey,
    readAll: qcRepo.readAll,
    findAll: qcRepo.findAll,
    findWhere: qcRepo.findWhere,
    findById: qcRepo.findById,
    findOne: qcRepo.findOne,
    exists: qcRepo.exists,
    insert: qcRepo.insert,
    save: saveQCInspection,
    update: qcRepo.update,
    upsert: qcRepo.upsert,
    remove: qcRepo.remove,
    delete: qcRepo.remove,
    batchInsert: qcRepo.batchInsert,
    batchUpdate: qcRepo.batchUpdate,
    batchDelete: qcRepo.batchDelete,
    count: qcRepo.count,
    clearCache: qcRepo.clearCache,

    // Custom QC Domain Methods
    findByJobId: findByJobId,
    findDefectsByJobId: findDefectsByJobId,
    saveQCInspection: saveQCInspection
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = QCRepository;
}
