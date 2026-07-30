/**
 * Body & Paint Management System (BPMS) - Document Repository
 * 
 * Manages database persistence for vehicle documents, estimates, insurance claim forms,
 * invoices, SPK, and registration certificates (JOB_DOCUMENT).
 * Extends BaseRepository with domain-specific Document operations.
 * 
 * @module DocumentRepository
 */

const DocumentRepository = (function () {
  'use strict';

  const sheetName = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.JOB_DOCUMENT : 'JOB_DOCUMENT';

  const repo = BaseRepository.create(sheetName, 'docId', {
    cacheTtlSeconds: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.CACHE_TTL.TRANSACTIONAL : 120
  });

  /**
   * Creates a new document record in the JOB_DOCUMENT sheet.
   * 
   * @param {Object} docData 
   * @returns {Object} Created document entity.
   */
  function createDoc(docData) {
    const data = typeof Utils !== 'undefined' && Utils.deepClone ? Utils.deepClone(docData || {}) : Object.assign({}, docData);
    if (!data.docId) {
      data.docId = 'DOC-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    }
    const now = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
    const entity = {
      docId: data.docId,
      jobId: data.jobId,
      docCategory: data.docCategory || 'OTHER', // ESTIMATE, INSURANCE_CLAIM, INVOICE, SPK, WORK_ORDER, KTP_STNK, OTHER
      docName: data.docName || data.fileName || 'document.pdf',
      fileName: data.fileName || data.docName || 'document.pdf',
      fileId: data.fileId || '',
      fileUrl: data.fileUrl || '',
      thumbnailUrl: data.thumbnailUrl || '',
      mimeType: data.mimeType || 'application/pdf',
      fileSize: data.fileSize || 0,
      description: data.description || '',
      uploadedBy: data.uploadedBy || 'SYSTEM',
      uploadedAt: data.uploadedAt || now,
      updatedAt: now,
      isDeleted: false
    };

    return repo.save(entity);
  }

  /**
   * Finds a document record by ID.
   * 
   * @param {string} docId 
   * @returns {Object|null}
   */
  function findById(docId) {
    if (!docId) return null;
    const record = repo.findById(docId);
    if (!record || record.isDeleted === true || record.isDeleted === 'true') {
      return null;
    }
    return record;
  }

  /**
   * Retrieves all active document records for a given Job ID.
   * 
   * @param {string} jobId 
   * @returns {Array<Object>}
   */
  function findByJobId(jobId) {
    if (!jobId) return [];
    return repo.readAll().filter(d => d.jobId == jobId && d.isDeleted !== true && d.isDeleted !== 'true');
  }

  /**
   * Retrieves documents filtered by Job ID and document category (ESTIMATE, INVOICE, etc).
   * 
   * @param {string} jobId 
   * @param {string} docCategory 
   * @returns {Array<Object>}
   */
  function findByCategory(jobId, docCategory) {
    if (!jobId) return [];
    const cat = String(docCategory || '').toUpperCase();
    return findByJobId(jobId).filter(d => String(d.docCategory || '').toUpperCase() === cat);
  }

  /**
   * Updates metadata for an existing document record.
   * 
   * @param {string} docId 
   * @param {Object} updateData 
   * @returns {Object|null} Updated entity or null.
   */
  function updateDoc(docId, updateData) {
    const existing = findById(docId);
    if (!existing) {
      throw new Error(`Document with ID '${docId}' not found`);
    }

    const payload = typeof Utils !== 'undefined' && Utils.deepClone ? Utils.deepClone(updateData) : Object.assign({}, updateData);
    payload.docId = docId;
    payload.updatedAt = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();

    return repo.update(docId, payload);
  }

  /**
   * Performs a soft delete on a document record.
   * 
   * @param {string} docId 
   * @returns {boolean} True if deleted successfully.
   */
  function deleteDocument(docId) {
    const existing = findById(docId);
    if (!existing) return false;

    return repo.update(docId, {
      isDeleted: true,
      updatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    }) !== null;
  }

  /**
   * Counts active documents for a given job.
   * 
   * @param {string} jobId 
   * @returns {number}
   */
  function countByJob(jobId) {
    return findByJobId(jobId).length;
  }

  /**
   * Reads all document records.
   * 
   * @returns {Array<Object>}
   */
  function getAll() {
    return repo.readAll().filter(d => d.isDeleted !== true && d.isDeleted !== 'true');
  }

  return {
    sheetName: repo.sheetName,
    primaryKey: repo.primaryKey,
    create: createDoc,
    save: createDoc,
    findById: findById,
    findByJobId: findByJobId,
    findByCategory: findByCategory,
    update: updateDoc,
    delete: deleteDocument,
    remove: deleteDocument,
    countByJob: countByJob,
    getAll: getAll,
    readAll: getAll,
    clearCache: repo.clearCache
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DocumentRepository;
}
