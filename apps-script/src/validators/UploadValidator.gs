/**
 * Body & Paint Management System (BPMS) - Upload Validator
 * 
 * Validates request inputs for photo and document uploads, progress stage tags,
 * file replacements, deletions, metadata edits, and MIME type / file size constraints.
 * 
 * @module UploadValidator
 */

const UploadValidator = (function () {
  'use strict';

  const ALLOWED_PHOTO_MIMES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/gif'
  ];

  const ALLOWED_DOC_MIMES = [
    'application/pdf',
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ];

  const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

  /**
   * Validates photo upload payloads (Before Repair, After Repair, QC).
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of validation errors (empty if valid).
   */
  function validatePhotoUpload(payload) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      return [{ field: 'body', message: 'Request payload must be a non-empty object' }];
    }

    if (Utils.isEmpty(payload.jobId)) {
      errors.push({ field: 'jobId', message: 'jobId is required' });
    }

    if (Utils.isEmpty(payload.base64Data)) {
      errors.push({ field: 'base64Data', message: 'base64Data content is required for file upload' });
    }

    if (payload.mimeType && ALLOWED_PHOTO_MIMES.indexOf(String(payload.mimeType).toLowerCase()) === -1) {
      errors.push({ field: 'mimeType', message: `Invalid photo mimeType '${payload.mimeType}'. Allowed: ${ALLOWED_PHOTO_MIMES.join(', ')}` });
    }

    if (payload.fileSize && Number(payload.fileSize) > MAX_FILE_SIZE_BYTES) {
      errors.push({ field: 'fileSize', message: `File size exceeds 10MB limit (Current: ${(payload.fileSize / 1024 / 1024).toFixed(2)} MB)` });
    }

    return errors;
  }

  /**
   * Validates stage progress photo upload payloads.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>}
   */
  function validateProgressPhotoUpload(payload) {
    const errors = validatePhotoUpload(payload);
    if (Utils.isEmpty(payload.stageCode)) {
      errors.push({ field: 'stageCode', message: 'stageCode is required for progress photo upload' });
    }
    return errors;
  }

  /**
   * Validates document upload payloads.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>}
   */
  function validateDocumentUpload(payload) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      return [{ field: 'body', message: 'Request payload must be a non-empty object' }];
    }

    if (Utils.isEmpty(payload.jobId)) {
      errors.push({ field: 'jobId', message: 'jobId is required' });
    }

    if (Utils.isEmpty(payload.base64Data)) {
      errors.push({ field: 'base64Data', message: 'base64Data content is required for document upload' });
    }

    if (Utils.isEmpty(payload.docCategory) && Utils.isEmpty(payload.category)) {
      errors.push({ field: 'docCategory', message: 'docCategory is required (e.g. ESTIMATE, INSURANCE_CLAIM, INVOICE, SPK, WORK_ORDER)' });
    }

    if (payload.mimeType && ALLOWED_DOC_MIMES.indexOf(String(payload.mimeType).toLowerCase()) === -1) {
      errors.push({ field: 'mimeType', message: `Invalid document mimeType '${payload.mimeType}'. Allowed: PDF, Images, Word, Excel` });
    }

    if (payload.fileSize && Number(payload.fileSize) > MAX_FILE_SIZE_BYTES) {
      errors.push({ field: 'fileSize', message: `File size exceeds 10MB limit (Current: ${(payload.fileSize / 1024 / 1024).toFixed(2)} MB)` });
    }

    return errors;
  }

  /**
   * Validates file replacement requests.
   * 
   * @param {Object} payload 
   * @param {string} fileType - 'photo' or 'document'
   * @returns {Array<Object>}
   */
  function validateReplace(payload, fileType) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      return [{ field: 'body', message: 'Request payload must be a non-empty object' }];
    }

    const idField = fileType === 'photo' ? 'photoId' : 'docId';
    if (Utils.isEmpty(payload[idField])) {
      errors.push({ field: idField, message: `${idField} is required for replacement` });
    }

    if (Utils.isEmpty(payload.base64Data)) {
      errors.push({ field: 'base64Data', message: 'base64Data is required for file replacement' });
    }

    return errors;
  }

  /**
   * Validates metadata update requests.
   * 
   * @param {Object} payload 
   * @param {string} fileType - 'photo' or 'document'
   * @returns {Array<Object>}
   */
  function validateMetadataUpdate(payload, fileType) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      return [{ field: 'body', message: 'Request payload must be a non-empty object' }];
    }

    const idField = fileType === 'photo' ? 'photoId' : 'docId';
    if (Utils.isEmpty(payload[idField])) {
      errors.push({ field: idField, message: `${idField} is required for metadata update` });
    }

    return errors;
  }

  return {
    validatePhotoUpload: validatePhotoUpload,
    validateProgressPhotoUpload: validateProgressPhotoUpload,
    validateDocumentUpload: validateDocumentUpload,
    validateReplace: validateReplace,
    validateMetadataUpdate: validateMetadataUpdate
  };
})();
