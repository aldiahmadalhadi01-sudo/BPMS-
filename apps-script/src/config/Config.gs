/**
 * Body & Paint Management System (BPMS) - Central Configuration
 * 
 * Provides centralized configuration parameters, sheet name constants, cache TTLs,
 * lock execution timeouts, and environment property accessors for the GAS Web App.
 * 
 * @module Config
 */

const Config = (function () {
  'use strict';

  /**
   * Default fallback configuration values when ScriptProperties are not initialized.
   * @private
   */
  const DEFAULTS = {
    SPREADSHEET_ID: '',
    APP_VERSION: '1.1.0',
    ENVIRONMENT: 'production',
    JWT_SECRET: 'bpms-jwt-enterprise-secret-key-2026-v1',
    JWT_EXPIRATION_SECONDS: 28800, // 8 hours
    REFRESH_TOKEN_EXPIRATION_SECONDS: 604800, // 7 days
    DEFAULT_PAGE_SIZE: 20,
    MAX_PAGE_SIZE: 100,
    LOCK_TIMEOUT_MS: 10000, // 10 seconds
    CACHE_TTL_LOOKUP_SECONDS: 21600, // 6 hours
    CACHE_TTL_MASTER_SECONDS: 3600, // 1 hour
    CACHE_TTL_JOB_SECONDS: 300, // 5 minutes
    LOG_LEVEL: 'INFO', // DEBUG, INFO, WARNING, ERROR
    MAX_FILE_SIZE_BYTES: 10485760 // 10 MB
  };

  /**
   * Database Sheet Names mapped strictly to BPMS_V1.1_DATABASE.xlsx workbook specifications.
   * @type {Readonly<Object<string, string>>}
   */
  const SHEETS = Object.freeze({
    MASTER_USER: 'MASTER_USER',
    MASTER_ROLE: 'MASTER_ROLE',
    MASTER_VENDOR: 'MASTER_VENDOR',
    MASTER_STALL: 'MASTER_STALL',
    MASTER_CUSTOMER: 'MASTER_CUSTOMER',
    MASTER_VEHICLE: 'MASTER_VEHICLE',
    MASTER_PROCESS: 'MASTER_PROCESS',
    MASTER_PANEL: 'MASTER_PANEL',
    MASTER_DAMAGE_TYPE: 'MASTER_DAMAGE_TYPE',
    LOOKUP: 'LOOKUP',
    JOB_HEADER: 'JOB_HEADER',
    JOB_PROCESS: 'JOB_PROCESS',
    JOB_PROCESS_HISTORY: 'JOB_PROCESS_HISTORY',
    JOB_DAMAGE: 'JOB_DAMAGE',
    JOB_PHOTO: 'JOB_PHOTO',
    JOB_DOCUMENT: 'JOB_DOCUMENT',
    JOB_QC: 'JOB_QC',
    JOB_STOP: 'JOB_STOP',
    DELIVERY: 'DELIVERY',
    LOG_ACTIVITY: 'LOG_ACTIVITY'
  });

  /**
   * HTTP Status Codes for standardized API responses.
   * @type {Readonly<Object<string, number>>}
   */
  const HTTP_STATUS = Object.freeze({
    OK: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_SERVER_ERROR: 500
  });

  /**
   * Error Codes for structured API error categorization.
   * @type {Readonly<Object<string, string>>}
   */
  const ERROR_CODES = Object.freeze({
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    AUTH_EXPIRED_TOKEN: 'AUTH_EXPIRED_TOKEN',
    AUTH_INVALID_TOKEN: 'AUTH_INVALID_TOKEN',
    AUTH_INSUFFICIENT_ROLE: 'AUTH_INSUFFICIENT_ROLE',
    RESOURCE_NOT_FOUND: 'RESOURCE_NOT_FOUND',
    DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
    BR_DUPLICATE_ACTIVE_JOB: 'BR_DUPLICATE_ACTIVE_JOB',
    BR_QC_ZERO_DEFECT_VIOLATION: 'BR_QC_ZERO_DEFECT_VIOLATION',
    BR_STALL_CAPACITY_FULL: 'BR_STALL_CAPACITY_FULL',
    BR_INVALID_STAGE_SEQUENCE: 'BR_INVALID_STAGE_SEQUENCE',
    BR_VIN_FORMAT_INVALID: 'BR_VIN_FORMAT_INVALID',
    LOCK_ACQUISITION_FAILED: 'LOCK_ACQUISITION_FAILED',
    INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR'
  });

  /**
   * Fetches a configuration property from Google ScriptProperties with fallback to DEFAULTS.
   * Why: Ensures zero runtime hardcoding while providing safe runtime defaults.
   * 
   * @param {string} key - Script property key name.
   * @param {string|number|boolean} [defaultValue] - Optional override fallback value.
   * @returns {string|number|boolean} Resolved property value.
   */
  function getProperty(key, defaultValue) {
    try {
      const scriptProperties = PropertiesService.getScriptProperties();
      const value = scriptProperties.getProperty(key);
      if (value !== null && value !== undefined && value !== '') {
        if (value === 'true') return true;
        if (value === 'false') return false;
        if (!isNaN(value) && value.trim() !== '') return Number(value);
        return value;
      }
    } catch (e) {
      // PropertiesService might be unavailable in certain mock test contexts
    }
    if (defaultValue !== undefined) return defaultValue;
    return DEFAULTS[key] !== undefined ? DEFAULTS[key] : null;
  }

  /**
   * Sets a configuration property into Google ScriptProperties.
   * Why: Allows dynamic runtime environment updates without modifying source code.
   * 
   * @param {string} key - Property key.
   * @param {string|number|boolean} value - Property value.
   */
  function setProperty(key, value) {
    const scriptProperties = PropertiesService.getScriptProperties();
    scriptProperties.setProperty(key, String(value));
  }

  /**
   * Retrieves the target Google Spreadsheet ID.
   * Why: Supports both bound active spreadsheets and external target spreadsheets by ID.
   * 
   * @returns {string} Active or configured Spreadsheet ID.
   */
  function getSpreadsheetId() {
    const configuredId = getProperty('SPREADSHEET_ID');
    if (configuredId) {
      return configuredId;
    }
    try {
      return SpreadsheetApp.getActiveSpreadsheet().getId();
    } catch (e) {
      return DEFAULTS.SPREADSHEET_ID;
    }
  }

  return {
    DEFAULTS: Object.freeze(DEFAULTS),
    SHEETS: SHEETS,
    HTTP_STATUS: HTTP_STATUS,
    ERROR_CODES: ERROR_CODES,
    getProperty: getProperty,
    setProperty: setProperty,
    getSpreadsheetId: getSpreadsheetId
  };
})();
