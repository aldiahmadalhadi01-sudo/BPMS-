/**
 * Body & Paint Management System (BPMS) - Upload Controller
 * 
 * Handles photo and document uploads to Google Drive, thumbnail generation,
 * metadata updates, file replacements, and photo/document deletions.
 * 
 * @module UploadController
 */

const UploadController = (function () {
  'use strict';

  /**
   * Helper to execute UploadValidator and throw ValidationError on error list.
   * @private
   */
  function runValidation(validatorFn, payload, arg2, errorMessage) {
    if (typeof validatorFn === 'function') {
      const errors = arg2 ? validatorFn(payload, arg2) : validatorFn(payload);
      if (errors && errors.length > 0) {
        BaseController.validationError(errors, errorMessage || 'Upload validation failed');
      }
    }
  }

  /**
   * POST /upload/photo/before or action=upload/photo/before
   * Uploads initial damage/intake photo before repair work begins.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function uploadBeforeRepairPhoto(req) {
    return BaseController.logExecution('UploadController.uploadBeforeRepairPhoto', function () {
      const body = req.body || {};
      if (typeof UploadValidator !== 'undefined') {
        runValidation(UploadValidator.validatePhotoUpload, body, null, 'Before repair photo validation failed');
      }
      const user = req.user || { id: 'ANONYMOUS', role: 'TECHNICIAN' };
      const result = PhotoService.uploadBeforeRepair(body.jobId, body, user);
      return BaseController.created(result, 'Before-repair photo uploaded successfully');
    });
  }

  /**
   * POST /upload/photo/progress or action=upload/photo/progress
   * Uploads stage-specific progress photo during active repair.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function uploadProgressPhoto(req) {
    return BaseController.logExecution('UploadController.uploadProgressPhoto', function () {
      const body = req.body || {};
      if (typeof UploadValidator !== 'undefined') {
        runValidation(UploadValidator.validateProgressPhotoUpload, body, null, 'Progress photo validation failed');
      }
      const user = req.user || { id: 'ANONYMOUS', role: 'TECHNICIAN' };
      const result = PhotoService.uploadProgress(body.jobId, body.stageCode, body, user);
      return BaseController.created(result, `Progress photo uploaded for stage '${body.stageCode}'`);
    });
  }

  /**
   * POST /upload/photo/after or action=upload/photo/after
   * Uploads completion photo after repair stage or final delivery.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function uploadAfterRepairPhoto(req) {
    return BaseController.logExecution('UploadController.uploadAfterRepairPhoto', function () {
      const body = req.body || {};
      if (typeof UploadValidator !== 'undefined') {
        runValidation(UploadValidator.validatePhotoUpload, body, null, 'After repair photo validation failed');
      }
      const user = req.user || { id: 'ANONYMOUS', role: 'TECHNICIAN' };
      const result = PhotoService.uploadAfterRepair(body.jobId, body, user);
      return BaseController.created(result, 'After-repair photo uploaded successfully');
    });
  }

  /**
   * GET /upload/photo/list or action=upload/photo/list
   * Lists all photos associated with a repair job.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function listPhotos(req) {
    return BaseController.logExecution('UploadController.listPhotos', function () {
      const q = req.query || {};
      if (Utils.isEmpty(q.jobId)) {
        BaseController.fail("Query parameter 'jobId' is required", 400, 'MISSING_PARAM');
      }
      const data = PhotoService.getPhotosByJob(q.jobId, q.category);
      return BaseController.success(data, 'Job photos retrieved successfully');
    });
  }

  /**
   * POST /upload/photo/delete or action=upload/photo/delete
   * Soft deletes or removes a photo file from Google Drive.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function deletePhoto(req) {
    return BaseController.logExecution('UploadController.deletePhoto', function () {
      const body = req.body || {};
      if (Utils.isEmpty(body.photoId)) {
        BaseController.fail("Body field 'photoId' is required for deletion", 400, 'MISSING_PARAM');
      }
      const user = req.user || { id: 'ANONYMOUS' };
      const success = PhotoService.deletePhoto(body.photoId, user);
      return BaseController.success({ photoId: body.photoId, deleted: success }, 'Photo deleted successfully');
    });
  }

  /**
   * POST /upload/photo/replace or action=upload/photo/replace
   * Replaces existing photo file contents in Google Drive.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function replacePhoto(req) {
    return BaseController.logExecution('UploadController.replacePhoto', function () {
      const body = req.body || {};
      if (typeof UploadValidator !== 'undefined') {
        runValidation(UploadValidator.validateReplace, body, 'photo', 'Photo replacement validation failed');
      }
      const user = req.user || { id: 'ANONYMOUS' };
      const result = PhotoService.replacePhoto(body.photoId, body, user);
      return BaseController.success(result, 'Photo content replaced successfully');
    });
  }

  /**
   * POST /upload/photo/metadata or action=upload/photo/metadata
   * Updates photo metadata fields (caption, tags, notes).
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function updatePhotoMetadata(req) {
    return BaseController.logExecution('UploadController.updatePhotoMetadata', function () {
      const body = req.body || {};
      if (typeof UploadValidator !== 'undefined') {
        runValidation(UploadValidator.validateMetadataUpdate, body, 'photo', 'Photo metadata update validation failed');
      }
      const user = req.user || { id: 'ANONYMOUS' };
      const result = PhotoService.updatePhotoMetadata(body.photoId, body, user);
      return BaseController.success(result, 'Photo metadata updated successfully');
    });
  }

  /**
   * POST /upload/document or action=upload/document
   * Uploads official documents (Estimate, Insurance Claim, SPK, Invoice).
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function uploadDocument(req) {
    return BaseController.logExecution('UploadController.uploadDocument', function () {
      const body = req.body || {};
      if (typeof UploadValidator !== 'undefined') {
        runValidation(UploadValidator.validateDocumentUpload, body, null, 'Document upload validation failed');
      }
      const user = req.user || { id: 'ANONYMOUS' };
      const result = DocumentService.uploadDocument(body.jobId, body, user);
      return BaseController.created(result, `Document '${result.docName || 'file'}' uploaded successfully`);
    });
  }

  /**
   * GET /upload/document/list or action=upload/document/list
   * Returns list of documents associated with a repair job.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function listDocuments(req) {
    return BaseController.logExecution('UploadController.listDocuments', function () {
      const q = req.query || {};
      if (Utils.isEmpty(q.jobId)) {
        BaseController.fail("Query parameter 'jobId' is required", 400, 'MISSING_PARAM');
      }
      const data = DocumentService.getDocumentsByJob(q.jobId, q.docCategory || q.category);
      return BaseController.success(data, 'Job documents retrieved successfully');
    });
  }

  /**
   * POST /upload/document/delete or action=upload/document/delete
   * Removes document record and Drive file.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function deleteDocument(req) {
    return BaseController.logExecution('UploadController.deleteDocument', function () {
      const body = req.body || {};
      if (Utils.isEmpty(body.docId)) {
        BaseController.fail("Body field 'docId' is required for deletion", 400, 'MISSING_PARAM');
      }
      const user = req.user || { id: 'ANONYMOUS' };
      const success = DocumentService.deleteDocument(body.docId, user);
      return BaseController.success({ docId: body.docId, deleted: success }, 'Document deleted successfully');
    });
  }

  /**
   * POST /upload/document/replace or action=upload/document/replace
   * Replaces existing document file contents in Drive.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function replaceDocument(req) {
    return BaseController.logExecution('UploadController.replaceDocument', function () {
      const body = req.body || {};
      if (typeof UploadValidator !== 'undefined') {
        runValidation(UploadValidator.validateReplace, body, 'document', 'Document replacement validation failed');
      }
      const user = req.user || { id: 'ANONYMOUS' };
      const result = DocumentService.replaceDocument(body.docId, body, user);
      return BaseController.success(result, 'Document content replaced successfully');
    });
  }

  /**
   * POST /upload/document/metadata or action=upload/document/metadata
   * Updates document metadata fields.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function updateDocumentMetadata(req) {
    return BaseController.logExecution('UploadController.updateDocumentMetadata', function () {
      const body = req.body || {};
      if (typeof UploadValidator !== 'undefined') {
        runValidation(UploadValidator.validateMetadataUpdate, body, 'document', 'Document metadata update validation failed');
      }
      const user = req.user || { id: 'ANONYMOUS' };
      const result = DocumentService.updateDocumentMetadata(body.docId, body, user);
      return BaseController.success(result, 'Document metadata updated successfully');
    });
  }

  /**
   * GET /upload/thumbnail or action=upload/thumbnail
   * Generates direct view, download, and thumbnail URLs for Drive file ID.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getThumbnail(req) {
    return BaseController.logExecution('UploadController.getThumbnail', function () {
      const q = req.query || {};
      if (Utils.isEmpty(q.fileId)) {
        BaseController.fail("Query parameter 'fileId' is required", 400, 'MISSING_PARAM');
      }
      const size = Number(q.size) || 300;
      const data = {
        fileId: q.fileId,
        thumbnailUrl: ThumbnailService.getThumbnailUrl(q.fileId, size),
        smallThumbnailUrl: ThumbnailService.getThumbnailUrl(q.fileId, 120),
        previewUrl: ThumbnailService.getDirectViewUrl(q.fileId),
        highResUrl: ThumbnailService.getHighResUrl(q.fileId),
        downloadUrl: ThumbnailService.getDownloadUrl(q.fileId)
      };
      return BaseController.success(data, 'Thumbnail and file links generated successfully');
    });
  }

  return {
    uploadBeforeRepairPhoto: uploadBeforeRepairPhoto,
    uploadProgressPhoto: uploadProgressPhoto,
    uploadAfterRepairPhoto: uploadAfterRepairPhoto,
    listPhotos: listPhotos,
    deletePhoto: deletePhoto,
    replacePhoto: replacePhoto,
    updatePhotoMetadata: updatePhotoMetadata,
    uploadDocument: uploadDocument,
    listDocuments: listDocuments,
    deleteDocument: deleteDocument,
    replaceDocument: replaceDocument,
    updateDocumentMetadata: updateDocumentMetadata,
    getThumbnail: getThumbnail
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = UploadController;
}
