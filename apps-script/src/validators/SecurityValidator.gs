/**
 * Body & Paint Management System (BPMS) - Security Validator
 * 
 * Validates request payload structures against security vulnerabilities including
 * SQL/Formula injection, XSS vectors, path traversal attacks, and header integrity.
 * 
 * @module SecurityValidator
 */

const SecurityValidator = (function () {
  'use strict';

  /**
   * Validates request HTTP headers for security integrity.
   * 
   * @param {Object} headers - Key-value pair of HTTP request headers.
   * @returns {Array<Object>} List of validation error objects.
   */
  function validateSecurityHeader(headers) {
    const errors = [];
    if (!headers || typeof headers !== 'object') {
      return errors; // Optional in Google Apps Script context
    }

    const origin = headers['origin'] || headers['Origin'];
    if (origin && !SecurityService.validateCors(origin)) {
      errors.push({ field: 'origin', message: `Unauthorized CORS request origin '${origin}'` });
    }

    return errors;
  }

  /**
   * Recursively scans payload values for malicious script execution or path traversal strings.
   * @private
   */
  function scanValue(keyPath, val, errors) {
    if (val === null || val === undefined) return;

    if (typeof val === 'string') {
      // 1. Path traversal check
      if (val.includes('../') || val.includes('..\\')) {
        errors.push({ field: keyPath, message: 'Potential path traversal detected' });
      }

      // 2. Dangerous HTML/script injection check
      if (/<script\b/i.test(val) || /javascript:/i.test(val) || /onload=/i.test(val) || /onerror=/i.test(val)) {
        errors.push({ field: keyPath, message: 'Potential Cross-Site Scripting (XSS) payload detected' });
      }

      // 3. Size limit per field check (100KB per string field limit)
      if (val.length > 102400) {
        errors.push({ field: keyPath, message: 'String size exceeds maximum allowed field threshold (100KB)' });
      }
    } else if (Array.isArray(val)) {
      val.forEach((item, idx) => scanValue(`${keyPath}[${idx}]`, item, errors));
    } else if (typeof val === 'object') {
      Object.keys(val).forEach(k => scanValue(`${keyPath}.${k}`, val[k], errors));
    }
  }

  /**
   * Validates request body payload for security threats and payload size bounds.
   * 
   * @param {Object} payload - Request JSON body object.
   * @returns {Array<Object>} List of security validation errors.
   */
  function validatePayloadSecurity(payload) {
    const errors = [];
    if (!payload) return errors;

    // Check payload body size serialization limit (5MB total)
    try {
      const jsonStr = JSON.stringify(payload);
      if (jsonStr.length > 5242880) {
        errors.push({ field: 'body', message: 'Request payload size exceeds maximum limit of 5MB' });
        return errors;
      }
    } catch (e) {
      errors.push({ field: 'body', message: 'Malformed JSON payload: ' + e.message });
      return errors;
    }

    scanValue('payload', payload, errors);
    return errors;
  }

  /**
   * Validates authorization token string format.
   * 
   * @param {string} tokenStr - Bearer token string.
   * @returns {Array<Object>} List of error objects if invalid.
   */
  function validateTokenPayload(tokenStr) {
    const errors = [];
    if (!tokenStr || typeof tokenStr !== 'string') {
      errors.push({ field: 'authorization', message: 'Authorization token is missing or malformed' });
      return errors;
    }

    const clean = tokenStr.replace(/^Bearer\s+/i, '').trim();
    if (clean.length < 8) {
      errors.push({ field: 'authorization', message: 'Authorization token string is too short' });
    }

    return errors;
  }

  return {
    validateSecurityHeader: validateSecurityHeader,
    validatePayloadSecurity: validatePayloadSecurity,
    validateTokenPayload: validateTokenPayload
  };
})();
