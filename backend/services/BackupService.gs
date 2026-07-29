/**
 * Body & Paint Management System (BPMS) - Backup Service
 * 
 * Provides automated database backup, point-in-time recovery/restore, snapshot generation,
 * and automated retention policy enforcement for disaster recovery readiness.
 * 
 * @module BackupService
 */

const BackupService = (function () {
  'use strict';

  const DEFAULT_RETENTION_DAYS = 30;

  /**
   * Resolves target Google Drive folder for storing backup files.
   * @private
   */
  function getBackupFolder() {
    const folderId = Config.getProperty('BACKUP_DRIVE_FOLDER_ID', null);
    if (folderId) {
      try {
        return DriveApp.getFolderById(folderId);
      } catch (e) {
        Logger.warn('[BackupService] Custom backup folder ID invalid. Falling back to root Drive folder: ' + e.message);
      }
    }
    return DriveApp.getRootFolder();
  }

  /**
   * Creates a full copy backup of the primary BPMS Google Spreadsheet.
   * 
   * @param {string} [customName] - Optional custom filename prefix.
   * @returns {Object} Backup metadata { backupId, backupName, fileUrl, createdAt, sizeBytes }
   */
  function createFullBackup(customName) {
    const spreadsheetId = Config.getSpreadsheetId();
    if (!spreadsheetId) {
      throw new Error('Cannot perform backup: SPREADSHEET_ID is not configured');
    }

    const dateStr = Utils.formatDateShort(new Date());
    const isoStr = Utils.formatIsoDate();
    const backupName = customName || `BPMS_DB_BACKUP_${dateStr}_${Date.now()}`;

    const originalFile = DriveApp.getFileById(spreadsheetId);
    const backupFolder = getBackupFolder();
    
    // Create copy in backup folder
    const copiedFile = originalFile.makeCopy(backupName, backupFolder);
    
    const backupRecord = {
      backupId: copiedFile.getId(),
      backupName: copiedFile.getName(),
      fileUrl: copiedFile.getUrl(),
      sizeBytes: copiedFile.getSize(),
      createdAt: isoStr
    };

    Logger.audit('DATABASE_BACKUP_CREATED', 'SYSTEM', 'DATABASE', copiedFile.getId(), backupRecord);
    return backupRecord;
  }

  /**
   * Restores database sheet tab content from a specified backup spreadsheet.
   * 
   * @param {string} backupSpreadsheetId - Drive ID of the backup spreadsheet.
   * @param {Array<string>} [sheetsToRestore] - Specific sheet tab names, or all if omitted.
   * @returns {Object} Restore execution summary { restoredSheets: Array<string>, timestamp: string }
   */
  function restoreBackup(backupSpreadsheetId, sheetsToRestore) {
    if (!backupSpreadsheetId) {
      throw new Error('Restore failed: backupSpreadsheetId is required');
    }

    const currentSsId = Config.getSpreadsheetId();
    const targetSs = SpreadsheetApp.openById(currentSsId);
    const backupSs = SpreadsheetApp.openById(backupSpreadsheetId);

    const targetSheets = sheetsToRestore || [
      Config.SHEETS.REPAIR_JOBS,
      Config.SHEETS.STAGE_LOGS,
      Config.SHEETS.SUBLET_JOBS,
      Config.SHEETS.QC_INSPECTIONS
    ];

    const restoredList = [];

    targetSheets.forEach(sName => {
      const backupSheet = backupSs.getSheetByName(sName);
      if (backupSheet) {
        let targetSheet = targetSs.getSheetByName(sName);
        if (!targetSheet) {
          targetSheet = targetSs.insertSheet(sName);
        } else {
          targetSheet.clear();
        }

        const dataRange = backupSheet.getDataRange();
        if (dataRange.getNumRows() > 0 && dataRange.getNumColumns() > 0) {
          const values = dataRange.getValues();
          targetSheet.getRange(1, 1, values.length, values[0].length).setValues(values);
          restoredList.push(sName);
        }
      }
    });

    const result = {
      restoredSheets: restoredList,
      sourceBackupId: backupSpreadsheetId,
      restoredAt: Utils.formatIsoDate()
    };

    Logger.audit('DATABASE_RESTORE_EXECUTED', 'SYSTEM', 'DATABASE', currentSsId, result);
    return result;
  }

  /**
   * Lists all existing backup files in the backup folder.
   * 
   * @returns {Array<Object>} List of backup records sorted by creation time descending.
   */
  function listBackups() {
    const backupFolder = getBackupFolder();
    const files = backupFolder.searchFiles('name contains "BPMS_DB_BACKUP_" and trashed = false');
    
    const backups = [];
    while (files.hasNext()) {
      const file = files.next();
      backups.push({
        backupId: file.getId(),
        backupName: file.getName(),
        fileUrl: file.getUrl(),
        sizeBytes: file.getSize(),
        createdAt: file.getDateCreated().toISOString()
      });
    }

    backups.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return backups;
  }

  /**
   * Purges backup files older than configured retention period.
   * 
   * @param {number} [retentionDays=30] - Max allowed backup age in days.
   * @returns {Object} { purgedCount: number, retentionDays: number }
   */
  function cleanOldBackups(retentionDays) {
    const days = typeof retentionDays === 'number' ? retentionDays : DEFAULT_RETENTION_DAYS;
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    const backups = listBackups();
    let purgedCount = 0;

    backups.forEach(b => {
      if (new Date(b.createdAt) < cutoffDate) {
        try {
          DriveApp.getFileById(b.backupId).setTrashed(true);
          purgedCount++;
        } catch (e) {
          Logger.warn(`[BackupService] Failed to trash old backup ${b.backupId}: ${e.message}`);
        }
      }
    });

    Logger.info(`[BackupService] Backup retention cleanup completed. Purged ${purgedCount} backups older than ${days} days.`);
    return {
      purgedCount: purgedCount,
      retentionDays: days,
      executedAt: Utils.formatIsoDate()
    };
  }

  return {
    createFullBackup: createFullBackup,
    restoreBackup: restoreBackup,
    listBackups: listBackups,
    cleanOldBackups: cleanOldBackups
  };
})();
