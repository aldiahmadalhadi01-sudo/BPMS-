/**
 * Body & Paint Management System (BPMS) - Google Drive Service
 * 
 * Manages Google Drive folder hierarchies, file uploads, base64 decoding,
 * file replacements, trashes, permissions, and direct view/download URLs.
 * 
 * @module DriveService
 */

const DriveService = (function () {
  'use strict';

  const ROOT_FOLDER_NAME = 'BPMS_STORAGE';
  const JOBS_FOLDER_NAME = 'Jobs';

  /**
   * Retrieves or creates the root BPMS Drive folder.
   * 
   * @returns {GoogleAppsScript.Drive.Folder}
   */
  function getRootFolder() {
    try {
      const props = PropertiesService.getScriptProperties();
      const savedId = props.getProperty('BPMS_DRIVE_ROOT_ID');
      if (savedId) {
        try {
          return DriveApp.getFolderById(savedId);
        } catch (e) {
          Logger.warn(`[DriveService] Saved root folder ID invalid or inaccessible: ${e.message}`);
        }
      }

      const folders = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
      if (folders.hasNext()) {
        const folder = folders.next();
        props.setProperty('BPMS_DRIVE_ROOT_ID', folder.getId());
        return folder;
      }

      const newFolder = DriveApp.createFolder(ROOT_FOLDER_NAME);
      props.setProperty('BPMS_DRIVE_ROOT_ID', newFolder.getId());
      Logger.info(`[DriveService] Created root folder '${ROOT_FOLDER_NAME}' with ID ${newFolder.getId()}`);
      return newFolder;
    } catch (err) {
      Logger.error(`[DriveService] Error getting root folder: ${err.message}`);
      throw new Error(`Google Drive Root Folder access failed: ${err.message}`);
    }
  }

  /**
   * Retrieves or creates a dedicated folder for a specific Work Order (Job).
   * 
   * @param {string} jobId 
   * @param {string} [jobNo] 
   * @returns {GoogleAppsScript.Drive.Folder}
   */
  function getJobFolder(jobId, jobNo) {
    if (!jobId) throw new Error('Job ID is required to resolve Drive folder');
    const folderName = (jobNo || jobId).replace(/[/\\?%*:|"<>]/g, '-');

    const root = getRootFolder();
    let jobsParent = null;

    const existingJobsFolders = root.getFoldersByName(JOBS_FOLDER_NAME);
    if (existingJobsFolders.hasNext()) {
      jobsParent = existingJobsFolders.next();
    } else {
      jobsParent = root.createFolder(JOBS_FOLDER_NAME);
    }

    const jobFolders = jobsParent.getFoldersByName(folderName);
    if (jobFolders.hasNext()) {
      return jobFolders.next();
    }

    const newJobFolder = jobsParent.createFolder(folderName);
    Logger.info(`[DriveService] Created job folder '${folderName}' with ID ${newJobFolder.getId()}`);
    return newJobFolder;
  }

  /**
   * Retrieves or creates a subfolder within a Job folder (e.g. 'Photos' or 'Documents').
   * 
   * @param {string} jobId 
   * @param {string} subfolderName - 'Photos' or 'Documents'
   * @param {string} [jobNo] 
   * @returns {GoogleAppsScript.Drive.Folder}
   */
  function getJobSubfolder(jobId, subfolderName, jobNo) {
    const jobFolder = getJobFolder(jobId, jobNo);
    const subName = subfolderName || 'General';

    const existing = jobFolder.getFoldersByName(subName);
    if (existing.hasNext()) {
      return existing.next();
    }

    const newSubfolder = jobFolder.createFolder(subName);
    return newSubfolder;
  }

  /**
   * Utility to extract raw base64 data and mimeType if string contains Data URL scheme.
   * @private
   */
  function parseBase64Data(rawInput, defaultMimeType) {
    let cleanBase64 = String(rawInput || '').trim();
    let detectedMime = defaultMimeType || 'application/octet-stream';

    if (cleanBase64.indexOf('data:') === 0) {
      const parts = cleanBase64.split(',');
      const meta = parts[0];
      cleanBase64 = parts[1] || '';
      const mimeMatch = meta.match(/data:(.*?);/);
      if (mimeMatch && mimeMatch[1]) {
        detectedMime = mimeMatch[1];
      }
    }

    return {
      base64Data: cleanBase64,
      mimeType: detectedMime
    };
  }

  /**
   * Saves a base64 encoded file or blob into Google Drive.
   * 
   * @param {Object} options - { jobId, jobNo, subfolderName, fileName, base64Data, mimeType }
   * @returns {Object} { fileId, fileName, fileUrl, downloadUrl, mimeType, fileSize }
   */
  function saveFile(options) {
    const opts = options || {};
    if (!opts.jobId) throw new Error('jobId is required to save file');
    if (!opts.base64Data) throw new Error('File content (base64Data) is required');

    const parsed = parseBase64Data(opts.base64Data, opts.mimeType);
    const fileName = opts.fileName || 'file_' + Date.now();
    const mimeType = parsed.mimeType;

    const decodedBytes = Utilities.base64Decode(parsed.base64Data);
    const blob = Utilities.newBlob(decodedBytes, mimeType, fileName);

    const folder = getJobSubfolder(opts.jobId, opts.subfolderName || 'General', opts.jobNo);
    const file = folder.createFile(blob);

    // Set view permissions
    try {
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } catch (e) {
      Logger.warn(`[DriveService] Could not set sharing permissions on file ${file.getId()}: ${e.message}`);
    }

    const fileId = file.getId();
    const fileUrl = file.getUrl();
    const fileSize = file.getSize();

    return {
      fileId: fileId,
      fileName: file.getName(),
      fileUrl: fileUrl,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
      mimeType: mimeType,
      fileSize: fileSize
    };
  }

  /**
   * Replaces an existing Drive file with new base64 content.
   * 
   * @param {string} oldFileId 
   * @param {Object} options - { jobId, jobNo, subfolderName, fileName, base64Data, mimeType }
   * @returns {Object} New file metadata.
   */
  function replaceFile(oldFileId, options) {
    if (oldFileId) {
      deleteFile(oldFileId);
    }
    return saveFile(options);
  }

  /**
   * Trashes a file in Google Drive.
   * 
   * @param {string} fileId 
   * @returns {boolean} True if successfully trashed.
   */
  function deleteFile(fileId) {
    if (!fileId) return false;
    try {
      const file = DriveApp.getFileById(fileId);
      file.setTrashed(true);
      Logger.info(`[DriveService] Trashed file ${fileId}`);
      return true;
    } catch (err) {
      Logger.warn(`[DriveService] Error deleting file ${fileId}: ${err.message}`);
      return false;
    }
  }

  /**
   * Gets metadata for a file stored in Drive.
   * 
   * @param {string} fileId 
   * @returns {Object|null}
   */
  function getFileMetadata(fileId) {
    if (!fileId) return null;
    try {
      const file = DriveApp.getFileById(fileId);
      return {
        fileId: file.getId(),
        fileName: file.getName(),
        mimeType: file.getMimeType(),
        fileSize: file.getSize(),
        fileUrl: file.getUrl(),
        downloadUrl: `https://drive.google.com/uc?export=download&id=${file.getId()}`,
        dateCreated: Utils.formatIsoDate(file.getDateCreated()),
        lastUpdated: Utils.formatIsoDate(file.getLastUpdated())
      };
    } catch (e) {
      return null;
    }
  }

  return {
    getRootFolder: getRootFolder,
    getJobFolder: getJobFolder,
    getJobSubfolder: getJobSubfolder,
    saveFile: saveFile,
    replaceFile: replaceFile,
    deleteFile: deleteFile,
    getFileMetadata: getFileMetadata
  };
})();
