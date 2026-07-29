/**
 * Body & Paint Management System (BPMS) - Photo Service
 * 
 * High-level business logic orchestrator for vehicle inspection and repair stage photos:
 * - Upload Before Repair
 * - Upload Progress (by stage)
 * - Upload After Repair
 * - Photo Listing & Thumbnail Enrichment
 * - Photo Deletion (Drive trash + DB soft delete)
 * - Photo Replacement
 * - Metadata Management
 * 
 * @module PhotoService
 */

const PhotoService = (function () {
  'use strict';

  /**
   * Internal helper to process a photo upload.
   * @private
   */
  function processPhotoUpload(jobId, category, stageCode, payload, userContext) {
    if (!jobId) throw new Error('Job ID is required for photo upload');
    if (!payload || !payload.base64Data) throw new Error('Base64 photo data is required');

    const fileName = payload.fileName || payload.name || `photo_${category.toLowerCase()}_${Date.now()}.jpg`;
    const mimeType = payload.mimeType || 'image/jpeg';
    const uploadedBy = (userContext && (userContext.email || userContext.userId)) || payload.uploadedBy || 'SYSTEM';

    // Save physical file to Google Drive
    const driveResult = DriveService.saveFile({
      jobId: jobId,
      jobNo: payload.jobNo || jobId,
      subfolderName: 'Photos',
      fileName: fileName,
      base64Data: payload.base64Data,
      mimeType: mimeType
    });

    // Create DB record in JOB_PHOTO sheet
    const photoRecord = PhotoRepository.create({
      jobId: jobId,
      category: category,
      stageCode: stageCode || payload.stageCode || '',
      fileName: driveResult.fileName,
      fileId: driveResult.fileId,
      fileUrl: driveResult.fileUrl,
      mimeType: driveResult.mimeType,
      fileSize: driveResult.fileSize,
      description: payload.description || payload.remark || '',
      uploadedBy: uploadedBy
    });

    Logger.info(`[PhotoService] Successfully uploaded photo '${photoRecord.photoId}' (${category}) for Job ${jobId}`);

    return ThumbnailService.enrichRecord(photoRecord);
  }

  /**
   * Uploads initial vehicle inspection photo before repair begins.
   * 
   * @param {string} jobId 
   * @param {Object} payload 
   * @param {Object} [userContext] 
   * @returns {Object} Enriched photo entity.
   */
  function uploadBeforeRepair(jobId, payload, userContext) {
    return processPhotoUpload(jobId, 'BEFORE_REPAIR', '', payload, userContext);
  }

  /**
   * Uploads stage execution progress photo.
   * 
   * @param {string} jobId 
   * @param {string} stageCode - Repair stage code (e.g. DISASSEMBLY, SPRAY_BOOTH)
   * @param {Object} payload 
   * @param {Object} [userContext] 
   * @returns {Object} Enriched photo entity.
   */
  function uploadProgress(jobId, stageCode, payload, userContext) {
    if (!stageCode) throw new Error('Stage code is required for progress photo upload');
    return processPhotoUpload(jobId, 'IN_PROGRESS', stageCode, payload, userContext);
  }

  /**
   * Uploads final inspection photo after repair completion.
   * 
   * @param {string} jobId 
   * @param {Object} payload 
   * @param {Object} [userContext] 
   * @returns {Object} Enriched photo entity.
   */
  function uploadAfterRepair(jobId, payload, userContext) {
    return processPhotoUpload(jobId, 'AFTER_REPAIR', '', payload, userContext);
  }

  /**
   * Retrieves photos for a specific Work Order, enriched with thumbnail links.
   * 
   * @param {string} jobId 
   * @param {string} [category] - Optional category filter.
   * @returns {Object} { total: number, photos: Array<Object>, categorized: Object }
   */
  function getPhotosByJob(jobId, category) {
    if (!jobId) throw new Error('Job ID is required to fetch photos');

    let photos = category
      ? PhotoRepository.findByCategory(jobId, category)
      : PhotoRepository.findByJobId(jobId);

    const enriched = ThumbnailService.enrichRecords(photos);

    // Group by category for convenience
    const categorized = {
      BEFORE_REPAIR: [],
      IN_PROGRESS: [],
      AFTER_REPAIR: [],
      QC: [],
      OTHER: []
    };

    enriched.forEach(p => {
      const cat = String(p.category || 'OTHER').toUpperCase();
      if (!categorized[cat]) {
        categorized[cat] = [];
      }
      categorized[cat].push(p);
    });

    return {
      jobId: jobId,
      total: enriched.length,
      photos: enriched,
      categorized: categorized,
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Deletes a photo by ID (trashes file in Google Drive and soft-deletes DB record).
   * 
   * @param {string} photoId 
   * @param {Object} [userContext] 
   * @returns {boolean} True if deleted successfully.
   */
  function deletePhoto(photoId, userContext) {
    if (!photoId) throw new Error('Photo ID is required for deletion');

    const existing = PhotoRepository.findById(photoId);
    if (!existing) {
      throw new Error(`Photo with ID '${photoId}' not found`);
    }

    // Trash file in Drive if fileId exists
    if (existing.fileId) {
      DriveService.deleteFile(existing.fileId);
    }

    // Soft delete in database
    const deleted = PhotoRepository.delete(photoId);
    Logger.info(`[PhotoService] Deleted photo '${photoId}' for Job ${existing.jobId}`);
    return deleted;
  }

  /**
   * Replaces an existing photo's file content in Google Drive and updates its database record.
   * 
   * @param {string} photoId 
   * @param {Object} payload - New photo payload.
   * @param {Object} [userContext] 
   * @returns {Object} Enriched updated photo record.
   */
  function replacePhoto(photoId, payload, userContext) {
    if (!photoId) throw new Error('Photo ID is required for replacement');
    if (!payload || !payload.base64Data) throw new Error('New base64 photo data is required');

    const existing = PhotoRepository.findById(photoId);
    if (!existing) {
      throw new Error(`Photo with ID '${photoId}' not found`);
    }

    const fileName = payload.fileName || payload.name || existing.fileName;
    const mimeType = payload.mimeType || existing.mimeType;

    // Replace physical file in Drive
    const driveResult = DriveService.replaceFile(existing.fileId, {
      jobId: existing.jobId,
      jobNo: payload.jobNo || existing.jobId,
      subfolderName: 'Photos',
      fileName: fileName,
      base64Data: payload.base64Data,
      mimeType: mimeType
    });

    // Update database record
    const updatedRecord = PhotoRepository.update(photoId, {
      fileName: driveResult.fileName,
      fileId: driveResult.fileId,
      fileUrl: driveResult.fileUrl,
      mimeType: driveResult.mimeType,
      fileSize: driveResult.fileSize,
      description: payload.description !== undefined ? payload.description : existing.description
    });

    Logger.info(`[PhotoService] Replaced photo content for '${photoId}'`);
    return ThumbnailService.enrichRecord(updatedRecord);
  }

  /**
   * Updates metadata (description, category, stageCode) for a photo record.
   * 
   * @param {string} photoId 
   * @param {Object} metadataPayload 
   * @param {Object} [userContext] 
   * @returns {Object} Enriched updated photo record.
   */
  function updatePhotoMetadata(photoId, metadataPayload, userContext) {
    if (!photoId) throw new Error('Photo ID is required for metadata update');

    const existing = PhotoRepository.findById(photoId);
    if (!existing) {
      throw new Error(`Photo with ID '${photoId}' not found`);
    }

    const updates = {};
    if (metadataPayload.description !== undefined) updates.description = metadataPayload.description;
    if (metadataPayload.category) updates.category = String(metadataPayload.category).toUpperCase();
    if (metadataPayload.stageCode !== undefined) updates.stageCode = String(metadataPayload.stageCode).toUpperCase();

    const updatedRecord = PhotoRepository.update(photoId, updates);
    Logger.info(`[PhotoService] Updated metadata for photo '${photoId}'`);
    return ThumbnailService.enrichRecord(updatedRecord);
  }

  return {
    uploadBeforeRepair: uploadBeforeRepair,
    uploadProgress: uploadProgress,
    uploadAfterRepair: uploadAfterRepair,
    getPhotosByJob: getPhotosByJob,
    deletePhoto: deletePhoto,
    replacePhoto: replacePhoto,
    updatePhotoMetadata: updatePhotoMetadata
  };
})();
