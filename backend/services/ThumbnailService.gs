/**
 * Body & Paint Management System (BPMS) - Thumbnail Service
 * 
 * Generates and formats optimized image thumbnail URLs, preview links,
 * and high-resolution view URLs for photos and documents stored in Google Drive.
 * 
 * @module ThumbnailService
 */

const ThumbnailService = (function () {
  'use strict';

  /**
   * Generates a Google Drive thumbnail URL with a specified pixel width.
   * 
   * @param {string} fileId 
   * @param {number} [size=300] - Image width in pixels.
   * @returns {string} Thumbnail URL.
   */
  function getThumbnailUrl(fileId, size) {
    if (!fileId) return '';
    const sz = size || 300;
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${sz}`;
  }

  /**
   * Generates a direct preview / view URL for displaying in web or mobile app image components.
   * 
   * @param {string} fileId 
   * @returns {string} View URL.
   */
  function getDirectViewUrl(fileId) {
    if (!fileId) return '';
    return `https://drive.google.com/uc?export=view&id=${fileId}`;
  }

  /**
   * Generates a direct file download URL.
   * 
   * @param {string} fileId 
   * @returns {string} Download URL.
   */
  function getDownloadUrl(fileId) {
    if (!fileId) return '';
    return `https://drive.google.com/uc?export=download&id=${fileId}`;
  }

  /**
   * Generates a high-resolution preview URL suitable for full-screen photo viewer modals.
   * 
   * @param {string} fileId 
   * @returns {string} High-res thumbnail URL.
   */
  function getHighResUrl(fileId) {
    if (!fileId) return '';
    return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1200`;
  }

  /**
   * Enriches a photo or document database record with full URL properties.
   * 
   * @param {Object} record - Photo or Document entity.
   * @returns {Object} Record enriched with thumbnailUrl, previewUrl, downloadUrl, highResUrl.
   */
  function enrichRecord(record) {
    if (!record) return record;
    const fileId = record.fileId;
    if (!fileId) return record;

    const enriched = Utils.deepClone(record);
    enriched.thumbnailUrl = getThumbnailUrl(fileId, 300);
    enriched.smallThumbnailUrl = getThumbnailUrl(fileId, 120);
    enriched.previewUrl = getDirectViewUrl(fileId);
    enriched.highResUrl = getHighResUrl(fileId);
    enriched.downloadUrl = getDownloadUrl(fileId);

    return enriched;
  }

  /**
   * Enriches an array of photo or document records with thumbnail/view links.
   * 
   * @param {Array<Object>} records 
   * @returns {Array<Object>}
   */
  function enrichRecords(records) {
    if (!Array.isArray(records)) return [];
    return records.map(r => enrichRecord(r));
  }

  return {
    getThumbnailUrl: getThumbnailUrl,
    getDirectViewUrl: getDirectViewUrl,
    getDownloadUrl: getDownloadUrl,
    getHighResUrl: getHighResUrl,
    enrichRecord: enrichRecord,
    enrichRecords: enrichRecords
  };
})();
