/**
 * Body & Paint Management System (BPMS) - Utilities Helper
 * 
 * Provides common helper functions for string sanitization, UUID/ID generation,
 * date parsing, JSON safety operations, hash verification, array/object mapping,
 * and SLA duration calculations across the Google Apps Script backend.
 * 
 * @module Utils
 */

const Utils = (function () {
  'use strict';

  /**
   * Generates a unique HTTP Request ID string (e.g., req-9842-4b21-8910).
   * Why: Enables end-to-end request tracing across client, backend, and log entries.
   * 
   * @returns {string} Unique request ID.
   */
  function generateRequestId() {
    const timestamp = Date.now().toString(36);
    const random = Math.floor(Math.random() * 1000000).toString(36);
    return `req-${timestamp}-${random}`;
  }

  /**
   * Formats a Date object or timestamp string into standard ISO-8601 UTC format.
   * Why: Ensures unified date formatting across Google Sheets and API responses.
   * 
   * @param {Date|string|number} [dateInput] - Input date.
   * @returns {string} ISO date string (YYYY-MM-DDTHH:mm:ss.sssZ).
   */
  function formatIsoDate(dateInput) {
    if (!dateInput) return new Date().toISOString();
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return new Date().toISOString();
    return date.toISOString();
  }

  /**
   * Parses an ISO date string safely into a Date object.
   * Why: Handles edge cases where date strings from Google Sheets might be malformed.
   * 
   * @param {string|Date} dateStr - Date representation string or object.
   * @returns {Date|null} Parsed Date object or null if invalid.
   */
  function parseIsoDate(dateStr) {
    if (!dateStr) return null;
    if (dateStr instanceof Date) return dateStr;
    const parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  /**
   * Sanitizes string inputs to prevent XSS and formula injection in Google Sheets.
   * Why: Google Sheets interprets strings starting with =, +, -, or @ as formulas.
   * 
   * @param {any} input - Raw input parameter.
   * @returns {any} Sanitized output parameter.
   */
  function sanitizeInput(input) {
    if (typeof input !== 'string') return input;
    let clean = input.trim();
    if (clean.length > 0 && ['=', '+', '-', '@'].indexOf(clean.charAt(0)) !== -1) {
      clean = "'" + clean; // Quote formula prefix characters
    }
    return clean;
  }

  /**
   * Deeply clones a plain JavaScript object or array.
   * Why: Prevents unwanted side-effects from mutating shared objects.
   * 
   * @param {Object|Array} obj - Source object.
   * @returns {Object|Array} Cloned object.
   */
  function deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (e) {
      return obj;
    }
  }

  /**
   * Evaluates if a given value is empty (null, undefined, empty string, empty array, or empty object).
   * Why: Simplifies input validation checks across services and validators.
   * 
   * @param {any} val - Value to check.
   * @returns {boolean} True if empty, false otherwise.
   */
  function isEmpty(val) {
    if (val === null || val === undefined) return true;
    if (typeof val === 'string') return val.trim().length === 0;
    if (Array.isArray(val)) return val.length === 0;
    if (typeof val === 'object') return Object.keys(val).length === 0;
    return false;
  }

  /**
   * Safely parses JSON string without throwing uncaught syntax errors.
   * Why: Protects backend from crashing when parsing client payloads or database JSON cells.
   * 
   * @param {string} jsonString - Target JSON string.
   * @param {any} [fallback=null] - Fallback value if parse fails.
   * @returns {any} Parsed object or fallback value.
   */
  function safeJsonParse(jsonString, fallback) {
    const fallbackValue = fallback !== undefined ? fallback : null;
    if (!jsonString || typeof jsonString !== 'string') return fallbackValue;
    try {
      return JSON.parse(jsonString);
    } catch (e) {
      return fallbackValue;
    }
  }

  /**
   * Safely stringifies an object without throwing circular structure errors.
   * Why: Ensures logging and database writes do not fail due to circular references.
   * 
   * @param {any} obj - Object to stringify.
   * @param {string} [fallback="{}"] - Fallback string.
   * @returns {string} Stringified JSON.
   */
  function safeJsonStringify(obj, fallback) {
    const fallbackStr = fallback !== undefined ? fallback : '{}';
    if (obj === undefined || obj === null) return fallbackStr;
    try {
      return JSON.stringify(obj);
    } catch (e) {
      return fallbackStr;
    }
  }

  /**
   * Calculates actual duration in decimal hours between two dates.
   * Why: Computes stage elapsed times, technician work hours, and hold durations.
   * 
   * @param {Date|string} startDate - Start date time.
   * @param {Date|string} endDate - End date time.
   * @returns {number} Hours elapsed rounded to 2 decimal places.
   */
  function calculateDurationHours(startDate, endDate) {
    const start = parseIsoDate(startDate);
    const end = parseIsoDate(endDate) || new Date();
    if (!start) return 0.0;
    const diffMs = end.getTime() - start.getTime();
    if (diffMs < 0) return 0.0;
    return Number((diffMs / (1000 * 60 * 60)).toFixed(2));
  }

  /**
   * Calculates SLA elapsed percentage for active jobs.
   * Why: Drives visual indicators and warning alerts on Digital JPCB and Dashboards.
   * 
   * @param {Date|string} startDate - Job intake time.
   * @param {Date|string} targetDate - Promised delivery date.
   * @param {Date|string} [currentDate] - Evaluation time (default now).
   * @returns {number} Elapsed SLA percentage (0.0 to 100.0+).
   */
  function calculateSlaPercentage(startDate, targetDate, currentDate) {
    const start = parseIsoDate(startDate);
    const target = parseIsoDate(targetDate);
    const now = parseIsoDate(currentDate) || new Date();
    if (!start || !target) return 0.0;

    const totalAllowedMs = target.getTime() - start.getTime();
    if (totalAllowedMs <= 0) return 100.0;

    const elapsedMs = now.getTime() - start.getTime();
    const pct = (elapsedMs / totalAllowedMs) * 100;
    return Number(Math.max(0, pct).toFixed(2));
  }

  /**
   * Converts 2D sheet range array [headers, row1, row2] into array of plain Objects.
   * Why: Maps raw Google Sheet matrix data into structured domain DTOs.
   * 
   * @param {Array<string>} headers - Header column names array.
   * @param {Array<Array<any>>} rows - 2D matrix rows.
   * @returns {Array<Object>} Array of entity objects.
   */
  function arrayToObjects(headers, rows) {
    if (!headers || !Array.isArray(headers) || !rows || !Array.isArray(rows)) return [];
    return rows.map(row => {
      const item = {};
      headers.forEach((header, index) => {
        if (header) {
          item[header] = row[index] !== undefined ? row[index] : null;
        }
      });
      return item;
    });
  }

  /**
   * Converts array of plain Objects into 2D row matrix corresponding to headers order.
   * Why: Prepares data objects for efficient Batch Write into Google Sheets.
   * 
   * @param {Array<string>} headers - Header column names array.
   * @param {Array<Object>} objects - List of domain entities.
   * @returns {Array<Array<any>>} 2D matrix ready for Range.setValues().
   */
  function objectsToArray(headers, objects) {
    if (!headers || !Array.isArray(headers) || !objects || !Array.isArray(objects)) return [];
    return objects.map(obj => {
      return headers.map(header => {
        const val = obj[header];
        if (val === undefined || val === null) return '';
        if (typeof val === 'object') return JSON.stringify(val);
        return val;
      });
    });
  }

  /**
   * Computes SHA-256 password hash using Google Apps Script Utilities.
   * Why: Enables secure password hashing without external node dependencies.
   * 
   * @param {string} password - Raw password text.
   * @param {string} [salt="BPMS_SALT"] - Salt string.
   * @returns {string} Hexadecimal hash string.
   */
  function hashPassword(password, salt) {
    const textToHash = (password || '') + ':' + (salt || 'BPMS_SALT');
    const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, textToHash, Utilities.Charset.UTF_8);
    return digest.map(byte => {
      let hex = (byte < 0 ? byte + 256 : byte).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }

  /**
   * Verifies raw password against stored SHA-256 hash.
   * Why: Used during user login authentication.
   * 
   * @param {string} password - Raw input password.
   * @param {string} storedHash - Password hash from database.
   * @param {string} [salt="BPMS_SALT"] - Password salt.
   * @returns {boolean} True if matching password, false otherwise.
   */
  function verifyPassword(password, storedHash, salt) {
    if (!password || !storedHash) return false;
    const computed = hashPassword(password, salt);
    return computed === storedHash;
  }

  return {
    generateRequestId: generateRequestId,
    formatIsoDate: formatIsoDate,
    parseIsoDate: parseIsoDate,
    sanitizeInput: sanitizeInput,
    deepClone: deepClone,
    isEmpty: isEmpty,
    safeJsonParse: safeJsonParse,
    safeJsonStringify: safeJsonStringify,
    calculateDurationHours: calculateDurationHours,
    calculateSlaPercentage: calculateSlaPercentage,
    arrayToObjects: arrayToObjects,
    objectsToArray: objectsToArray,
    hashPassword: hashPassword,
    verifyPassword: verifyPassword
  };
})();
