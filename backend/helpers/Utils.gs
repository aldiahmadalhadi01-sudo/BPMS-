/**
 * Utils.gs
 * General helper functions for Google Apps Script
 */

var Utils = (function() {
  function generateUuid() {
    return Utilities.getUuid();
  }

  function getIsoTimestamp() {
    return new Date().toISOString();
  }

  function sanitizeString(str) {
    if (!str) return '';
    return String(str).trim();
  }

  return {
    generateUuid: generateUuid,
    getIsoTimestamp: getIsoTimestamp,
    sanitizeString: sanitizeString
  };
})();
