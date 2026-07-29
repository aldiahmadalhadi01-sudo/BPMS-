/**
 * Body & Paint Management System (BPMS) - Environment Configuration Manager
 * 
 * Provides centralized, type-safe access to ScriptProperties and environment settings.
 * Ensures strict separation between Environment variables, Configuration parameters, and System Constants.
 * No hardcoded environment properties.
 * 
 * @module Environment
 */

const Environment = (function () {
  'use strict';

  /**
   * Safe getter for PropertiesService ScriptProperties.
   * @private
   * @param {string} key 
   * @param {string} [defaultValue=""] 
   * @returns {string}
   */
  function getScriptProperty(key, defaultValue) {
    const fallback = defaultValue || '';
    try {
      if (typeof PropertiesService !== 'undefined' && PropertiesService.getScriptProperties) {
        const val = PropertiesService.getScriptProperties().getProperty(key);
        return val !== null && val !== undefined && val !== '' ? val : fallback;
      }
    } catch (e) {
      // Return fallback on error
    }
    return fallback;
  }

  /**
   * Retrieves active runtime environment name ('production', 'staging', 'development').
   * @returns {string}
   */
  function getEnvName() {
    return getScriptProperty('NODE_ENV', 'production').toLowerCase();
  }

  /**
   * Returns true if active environment is production.
   * @returns {boolean}
   */
  function isProduction() {
    return getEnvName() === 'production';
  }

  /**
   * Returns true if active environment is development.
   * @returns {boolean}
   */
  function isDevelopment() {
    return getEnvName() === 'development' || getEnvName() === 'dev';
  }

  /**
   * Retrieves target Google Spreadsheet ID from Script Properties or Config default.
   * @returns {string}
   */
  function getSpreadsheetId() {
    return getScriptProperty('BPMS_SPREADSHEET_ID', typeof Config !== 'undefined' && Config.getSpreadsheetId ? Config.getSpreadsheetId() : '');
  }

  /**
   * Retrieves API authentication secret key.
   * @returns {string}
   */
  function getApiSecretKey() {
    return getScriptProperty('BPMS_API_SECRET_KEY', '');
  }

  /**
   * Retrieves Google Drive root attachments folder ID.
   * @returns {string}
   */
  function getDriveFolderId() {
    return getScriptProperty('BPMS_DRIVE_FOLDER_ID', '');
  }

  /**
   * Retrieves allowed CORS origin domains list.
   * @returns {Array<string>}
   */
  function getAllowedOrigins() {
    const raw = getScriptProperty('BPMS_CORS_ALLOWED_ORIGINS', '*');
    if (raw === '*') return ['*'];
    return raw.split(',').map(s => s.trim()).filter(Boolean);
  }

  /**
   * Generic key-value script property lookup.
   * 
   * @param {string} key - Property key.
   * @param {string} [defaultValue=""] - Fallback value.
   * @returns {string}
   */
  function get(key, defaultValue) {
    return getScriptProperty(key, defaultValue);
  }

  return {
    getEnvName: getEnvName,
    isProduction: isProduction,
    isDevelopment: isDevelopment,
    getSpreadsheetId: getSpreadsheetId,
    getApiSecretKey: getApiSecretKey,
    getDriveFolderId: getDriveFolderId,
    getAllowedOrigins: getAllowedOrigins,
    get: get
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Environment;
}
