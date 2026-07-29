/**
 * Body & Paint Management System (BPMS) - Document Repository
 * 
 * Manages database persistence for vehicle documents, estimates, insurance claim forms,
 * invoices, SPK, and registration certificates (JOB_DOCUMENT).
 * 
 * @module DocumentRepository
 */

const DocumentRepository = (function () {
  'use strict';

  const repo = BaseRepository.create(Config.SHEETS.JOB_DOCUMENT, 'docId');

  /**
   * Creates a new document record in the JOB_DOCUMENT sheet.
   * 
   * @param {Object} docData 
   * @returns {Object} Created document entity.
   */
  function create(docData) {
    if (!docData.docId) {
      docData.docId = 'DOC-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    }
    const now = Utils.formatIsoDate();
    const entity = {
      docId: docData.docId,
      jobId: docData.jobId,
      docCategory: docData.docCategory || 'OTHER', // ESTIMATE, INSURANCE_CLAIM, INVOICE, SPK, WORK_ORDER, KTP_STNK, OTHER
      docName: docData.docName || docData.fileName || 'document.pdf',
      fileName: docData.fileName || docData.docName || 'document.pdf',
      fileId: docData.fileId || '',
      fileUrl: docData.fileUrl || '',
      thumbnailUrl: docData.thumbnailUrl || '',
      mimeType: docData.mimeType || 'application/pdf',
      fileSize: docData.fileSize || 0,
      description: docData.description || '',
      uploadedBy: docData.uploadedBy || 'SYSTEM',
      uploadedAt: docData.uploadedAt || now,
      updatedAt: now,
      isDeleted: false
    };

    return repo.create(entity);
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
  function update(docId, updateData) {
    const existing = findById(docId);
    if (!existing) {
      throw new Error(`Document with ID '${docId}' not found`);
    }

    const payload = Utils.deepClone(updateData);
    payload.docId = docId;
    payload.updatedAt = Utils.formatIsoDate();

    return repo.update('docId', docId, payload);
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

    repo.update('docId', docId, {
      isDeleted: true,
      updatedAt: Utils.formatIsoDate()
    });
    return true;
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
    create: create,
    findById: findById,
    findByJobId: findByJobId,
    findByCategory: findByCategory,
    update: update,
    delete: deleteDocument,
    countByJob: countByJob,
    getAll: getAll
  };
})();
