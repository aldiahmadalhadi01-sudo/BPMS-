/**
 * Body & Paint Management System (BPMS) - VersionManager
 * 
 * Versioning, database migration runner, and release metadata tracking module.
 * 
 * @module VersionManager
 */

const VersionManager = (function () {
  'use strict';

  const VERSION_INFO = {
    appVersion: '1.6.0-PROD',
    apiVersion: 'v1',
    dbVersion: '1.6.0',
    migrationVersion: 106,
    buildNumber: 'BPMS-2026.07-BUILD-106',
    gitCommit: 'c9ac9cf7',
    releasedAt: '2026-07-30'
  };

  const registeredMigrations = {};

  /**
   * Registers a database schema/data migration handler.
   */
  function registerMigration(versionNumber, migrationFn) {
    if (typeof versionNumber !== 'number' || typeof migrationFn !== 'function') {
      throw new Error('[VersionManager] Valid version number and handler required');
    }
    registeredMigrations[versionNumber] = migrationFn;
  }

  /**
   * Executes any pending database migrations up to current version.
   */
  function runPendingMigrations() {
    let executedCount = 0;
    const executed = [];

    Object.keys(registeredMigrations).forEach(vStr => {
      const vNum = Number(vStr);
      if (vNum <= VERSION_INFO.migrationVersion) {
        try {
          registeredMigrations[vNum]();
          executedCount++;
          executed.push(vNum);
        } catch (e) {
          if (typeof Logger !== 'undefined' && Logger.error) {
            Logger.error(`[VersionManager] Migration ${vNum} failed: ${e.message}`);
          }
        }
      }
    });

    return {
      currentVersion: VERSION_INFO.migrationVersion,
      executedCount: executedCount,
      executedMigrations: executed
    };
  }

  /**
   * Checks version compatibility against minimum required.
   */
  function isCompatible(requiredApiVersion) {
    if (!requiredApiVersion) return true;
    return VERSION_INFO.apiVersion === String(requiredApiVersion);
  }

  function getVersionInfo() {
    return Object.assign({}, VERSION_INFO);
  }

  return {
    getVersionInfo: getVersionInfo,
    registerMigration: registerMigration,
    runPendingMigrations: runPendingMigrations,
    isCompatible: isCompatible
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VersionManager;
}
