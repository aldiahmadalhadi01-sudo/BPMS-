/**
 * Body & Paint Management System (BPMS) - Photo Repository
 * 
 * Manages database persistence for vehicle inspection and repair stage photos (JOB_PHOTO).
 * Supports creation, queries by Job ID, stage, category, metadata updates, and soft deletes.
 * 
 * @module PhotoRepository
 */

const PhotoRepository = (function () {
  'use strict';

  const repo = BaseRepository.create(Config.SHEETS.JOB_PHOTO, 'photoId');

  /**
   * Creates a new photo record in the JOB_PHOTO sheet.
   * 
   * @param {Object} photoData
   * @returns {Object} Created photo entity.
   */
  function create(photoData) {
    if (!photoData.photoId) {
      photoData.photoId = 'PHO-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    }
    const now = Utils.formatIsoDate();
    const entity = {
      photoId: photoData.photoId,
      jobId: photoData.jobId,
      category: photoData.category || 'OTHER', // BEFORE_REPAIR, IN_PROGRESS, AFTER_REPAIR, QC, ACCIDENT, OTHER
      stageCode: photoData.stageCode || '',
      fileName: photoData.fileName || 'photo.jpg',
      fileId: photoData.fileId || '',
      fileUrl: photoData.fileUrl || '',
      thumbnailUrl: photoData.thumbnailUrl || '',
      mimeType: photoData.mimeType || 'image/jpeg',
      fileSize: photoData.fileSize || 0,
      description: photoData.description || '',
      uploadedBy: photoData.uploadedBy || 'SYSTEM',
      uploadedAt: photoData.uploadedAt || now,
      updatedAt: now,
      isDeleted: false
    };

    return repo.create(entity);
  }

  /**
   * Finds a photo record by ID.
   * 
   * @param {string} photoId 
   * @returns {Object|null}
   */
  function findById(photoId) {
    if (!photoId) return null;
    const record = repo.findById(photoId);
    if (!record || record.isDeleted === true || record.isDeleted === 'true') {
      return null;
    }
    return record;
  }

  /**
   * Retrieves all active photo records for a given Job ID.
   * 
   * @param {string} jobId 
   * @returns {Array<Object>}
   */
  function findByJobId(jobId) {
    if (!jobId) return [];
    return repo.readAll().filter(p => p.jobId == jobId && p.isDeleted !== true && p.isDeleted !== 'true');
  }

  /**
   * Retrieves photos filtered by Job ID and Category (BEFORE_REPAIR, IN_PROGRESS, AFTER_REPAIR, etc).
   * 
   * @param {string} jobId 
   * @param {string} category 
   * @returns {Array<Object>}
   */
  function findByCategory(jobId, category) {
    if (!jobId) return [];
    const cat = String(category || '').toUpperCase();
    return findByJobId(jobId).filter(p => String(p.category || '').toUpperCase() === cat);
  }

  /**
   * Retrieves photos filtered by Job ID and repair stage code.
   * 
   * @param {string} jobId 
   * @param {string} stageCode 
   * @returns {Array<Object>}
   */
  function findByStage(jobId, stageCode) {
    if (!jobId) return [];
    const stage = String(stageCode || '').toUpperCase();
    return findByJobId(jobId).filter(p => String(p.stageCode || '').toUpperCase() === stage);
  }

  /**
   * Updates metadata for an existing photo record.
   * 
   * @param {string} photoId 
   * @param {Object} updateData 
   * @returns {Object|null} Updated entity or null.
   */
  function update(photoId, updateData) {
    const existing = findById(photoId);
    if (!existing) {
      throw new Error(`Photo with ID '${photoId}' not found`);
    }

    const payload = Utils.deepClone(updateData);
    payload.photoId = photoId;
    payload.updatedAt = Utils.formatIsoDate();

    return repo.update('photoId', photoId, payload);
  }

  /**
   * Performs a soft delete on a photo record.
   * 
   * @param {string} photoId 
   * @returns {boolean} True if deleted successfully.
   */
  function deletePhoto(photoId) {
    const existing = findById(photoId);
    if (!existing) return false;

    repo.update('photoId', photoId, {
      isDeleted: true,
      updatedAt: Utils.formatIsoDate()
    });
    return true;
  }

  /**
   * Counts active photos for a given job.
   * 
   * @param {string} jobId 
   * @returns {number}
   */
  function countByJob(jobId) {
    return findByJobId(jobId).length;
  }

  /**
   * Reads all photo records.
   * 
   * @returns {Array<Object>}
   */
  function getAll() {
    return repo.readAll().filter(p => p.isDeleted !== true && p.isDeleted !== 'true');
  }

  return {
    create: create,
    findById: findById,
    findByJobId: findByJobId,
    findByCategory: findByCategory,
    findByStage: findByStage,
    update: update,
    delete: deletePhoto,
    countByJob: countByJob,
    getAll: getAll
  };
})();
