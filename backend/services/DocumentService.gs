/**
 * Body & Paint Management System (BPMS) - Document Service
 * 
 * Business logic orchestrator for vehicle documentation, repair estimates, insurance claims,
 * invoices, work orders, SPKs, and customer identification files.
 * 
 * @module DocumentService
 */

const DocumentService = (function () {
  'use strict';

  /**
   * Uploads a document associated with a Work Order.
   * 
   * @param {string} jobId 
   * @param {Object} payload - { docCategory, docName, fileName, base64Data, mimeType, description }
   * @param {Object} [userContext] 
   * @returns {Object} Enriched document entity.
   */
  function uploadDocument(jobId, payload, userContext) {
    if (!jobId) throw new Error('Job ID is required for document upload');
    if (!payload || !payload.base64Data) throw new Error('Base64 document content is required');

    const docCategory = String(payload.docCategory || payload.category || 'OTHER').toUpperCase();
    const docName = payload.docName || payload.fileName || payload.name || `doc_${docCategory.toLowerCase()}_${Date.now()}.pdf`;
    const mimeType = payload.mimeType || 'application/pdf';
    const uploadedBy = (userContext && (userContext.email || userContext.userId)) || payload.uploadedBy || 'SYSTEM';

    // Save physical document to Google Drive under /Documents folder
    const driveResult = DriveService.saveFile({
      jobId: jobId,
      jobNo: payload.jobNo || jobId,
      subfolderName: 'Documents',
      fileName: docName,
      base64Data: payload.base64Data,
      mimeType: mimeType
    });

    // Save metadata record into JOB_DOCUMENT sheet
    const docRecord = DocumentRepository.create({
      jobId: jobId,
      docCategory: docCategory,
      docName: docName,
      fileName: driveResult.fileName,
      fileId: driveResult.fileId,
      fileUrl: driveResult.fileUrl,
      mimeType: driveResult.mimeType,
      fileSize: driveResult.fileSize,
      description: payload.description || payload.remark || '',
      uploadedBy: uploadedBy
    });

    Logger.info(`[DocumentService] Successfully uploaded document '${docRecord.docId}' (${docCategory}) for Job ${jobId}`);

    return ThumbnailService.enrichRecord(docRecord);
  }

  /**
   * Retrieves all documents for a given Work Order, enriched with view and download links.
   * 
   * @param {string} jobId 
   * @param {string} [docCategory] - Optional document category filter.
   * @returns {Object} { total: number, documents: Array<Object>, categorized: Object }
   */
  function getDocumentsByJob(jobId, docCategory) {
    if (!jobId) throw new Error('Job ID is required to fetch documents');

    let docs = docCategory
      ? DocumentRepository.findByCategory(jobId, docCategory)
      : DocumentRepository.findByJobId(jobId);

    const enriched = ThumbnailService.enrichRecords(docs);

    // Group by document category
    const categorized = {
      ESTIMATE: [],
      INSURANCE_CLAIM: [],
      INVOICE: [],
      SPK: [],
      WORK_ORDER: [],
      KTP_STNK: [],
      OTHER: []
    };

    enriched.forEach(d => {
      const cat = String(d.docCategory || 'OTHER').toUpperCase();
      if (!categorized[cat]) {
        categorized[cat] = [];
      }
      categorized[cat].push(d);
    });

    return {
      jobId: jobId,
      total: enriched.length,
      documents: enriched,
      categorized: categorized,
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Deletes a document by ID (trashes file in Google Drive and soft-deletes DB record).
   * 
   * @param {string} docId 
   * @param {Object} [userContext] 
   * @returns {boolean} True if deleted successfully.
   */
  function deleteDocument(docId, userContext) {
    if (!docId) throw new Error('Document ID is required for deletion');

    const existing = DocumentRepository.findById(docId);
    if (!existing) {
      throw new Error(`Document with ID '${docId}' not found`);
    }

    // Trash physical file in Drive if fileId exists
    if (existing.fileId) {
      DriveService.deleteFile(existing.fileId);
    }

    // Soft delete record in database
    const deleted = DocumentRepository.delete(docId);
    Logger.info(`[DocumentService] Deleted document '${docId}' for Job ${existing.jobId}`);
    return deleted;
  }

  /**
   * Replaces an existing document's physical file content in Google Drive and updates metadata.
   * 
   * @param {string} docId 
   * @param {Object} payload - New document payload.
   * @param {Object} [userContext] 
   * @returns {Object} Enriched updated document record.
   */
  function replaceDocument(docId, payload, userContext) {
    if (!docId) throw new Error('Document ID is required for replacement');
    if (!payload || !payload.base64Data) throw new Error('New base64 document data is required');

    const existing = DocumentRepository.findById(docId);
    if (!existing) {
      throw new Error(`Document with ID '${docId}' not found`);
    }

    const docName = payload.docName || payload.fileName || existing.docName;
    const mimeType = payload.mimeType || existing.mimeType;

    // Replace file in Google Drive
    const driveResult = DriveService.replaceFile(existing.fileId, {
      jobId: existing.jobId,
      jobNo: payload.jobNo || existing.jobId,
      subfolderName: 'Documents',
      fileName: docName,
      base64Data: payload.base64Data,
      mimeType: mimeType
    });

    // Update database record
    const updatedRecord = DocumentRepository.update(docId, {
      docName: docName,
      fileName: driveResult.fileName,
      fileId: driveResult.fileId,
      fileUrl: driveResult.fileUrl,
      mimeType: driveResult.mimeType,
      fileSize: driveResult.fileSize,
      description: payload.description !== undefined ? payload.description : existing.description
    });

    Logger.info(`[DocumentService] Replaced document file for '${docId}'`);
    return ThumbnailService.enrichRecord(updatedRecord);
  }

  /**
   * Updates metadata (docCategory, docName, description) for a document record.
   * 
   * @param {string} docId 
   * @param {Object} metadataPayload 
   * @param {Object} [userContext] 
   * @returns {Object} Enriched updated document record.
   */
  function updateDocumentMetadata(docId, metadataPayload, userContext) {
    if (!docId) throw new Error('Document ID is required for metadata update');

    const existing = DocumentRepository.findById(docId);
    if (!existing) {
      throw new Error(`Document with ID '${docId}' not found`);
    }

    const updates = {};
    if (metadataPayload.docName) updates.docName = metadataPayload.docName;
    if (metadataPayload.docCategory) updates.docCategory = String(metadataPayload.docCategory).toUpperCase();
    if (metadataPayload.description !== undefined) updates.description = metadataPayload.description;

    const updatedRecord = DocumentRepository.update(docId, updates);
    Logger.info(`[DocumentService] Updated metadata for document '${docId}'`);
    return ThumbnailService.enrichRecord(updatedRecord);
  }

  return {
    uploadDocument: uploadDocument,
    getDocumentsByJob: getDocumentsByJob,
    deleteDocument: deleteDocument,
    replaceDocument: replaceDocument,
    updateDocumentMetadata: updateDocumentMetadata
  };
})();
