/**
 * Body & Paint Management System (BPMS) - Photo Repository
 * 
 * Manages database persistence for vehicle inspection and repair stage photos (JOB_PHOTO).
 * Supports creation, queries by Job ID, stage, category, metadata updates, and soft deletes.
 * Extends BaseRepository with domain-specific Photo operations.
 * 
 * @module PhotoRepository
 */

const PhotoRepository = (function () {
  'use strict';

  const sheetName = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.JOB_PHOTO : 'JOB_PHOTO';

  const repo = BaseRepository.create(sheetName, 'photoId', {
    cacheTtlSeconds: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.CACHE_TTL.TRANSACTIONAL : 120
  });

  /**
   * Creates a new photo record in the JOB_PHOTO sheet.
   * 
   * @param {Object} photoData
   * @returns {Object} Created photo entity.
   */
  function createPhoto(photoData) {
    const data = typeof Utils !== 'undefined' && Utils.deepClone ? Utils.deepClone(photoData || {}) : Object.assign({}, photoData);
    if (!data.photoId) {
      data.photoId = 'PHO-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    }
    const now = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
    const entity = {
      photoId: data.photoId,
      jobId: data.jobId,
      category: data.category || 'OTHER', // BEFORE_REPAIR, IN_PROGRESS, AFTER_REPAIR, QC, ACCIDENT, OTHER
      stageCode: data.stageCode || '',
      fileName: data.fileName || 'photo.jpg',
      fileId: data.fileId || '',
      fileUrl: data.fileUrl || '',
      thumbnailUrl: data.thumbnailUrl || '',
      mimeType: data.mimeType || 'image/jpeg',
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
  function updatePhoto(photoId, updateData) {
    const existing = findById(photoId);
    if (!existing) {
      throw new Error(`Photo with ID '${photoId}' not found`);
    }

    const payload = typeof Utils !== 'undefined' && Utils.deepClone ? Utils.deepClone(updateData) : Object.assign({}, updateData);
    payload.photoId = photoId;
    payload.updatedAt = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();

    return repo.update(photoId, payload);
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

    return repo.update(photoId, {
      isDeleted: true,
      updatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    }) !== null;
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
    sheetName: repo.sheetName,
    primaryKey: repo.primaryKey,
    create: createPhoto,
    save: createPhoto,
    findById: findById,
    findByJobId: findByJobId,
    findByCategory: findByCategory,
    findByStage: findByStage,
    update: updatePhoto,
    delete: deletePhoto,
    remove: deletePhoto,
    countByJob: countByJob,
    getAll: getAll,
    readAll: getAll,
    clearCache: repo.clearCache
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PhotoRepository;
}
