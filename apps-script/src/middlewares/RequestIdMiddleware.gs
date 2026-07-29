/**
 * Body & Paint Management System (BPMS) - Request ID Middleware
 * 
 * Generates a unique, high-entropy request identifier (e.g. req_1722250000000_a1b2) for every
 * incoming HTTP request. Attaches requestId to request context, logging context, and output metadata.
 * 
 * @module RequestIdMiddleware
 */

const RequestIdMiddleware = (function () {
  'use strict';

  /**
   * Generates a unique Request ID string.
   * @private
   * @returns {string}
   */
  function generateId() {
    if (typeof Utils !== 'undefined' && Utils.generateRequestId) {
      return Utils.generateRequestId();
    }
    const timestamp = Date.now();
    const randomHex = Math.floor(Math.random() * 65536).toString(16).padStart(4, '0');
    return `req_${timestamp}_${randomHex}`;
  }

  /**
   * Processes request and attaches unique requestId.
   * 
   * @param {Object} req - Standardized request object.
   * @param {Function} next - Middleware continuation callback.
   * @returns {*}
   */
  function handle(req, next) {
    if (!req) {
      req = {};
    }

    // Check if custom Request ID was supplied in query/header, otherwise generate new
    const existingId = req.query ? (req.query.requestId || req.query.request_id) : null;
    const reqId = existingId || generateId();

    req.requestId = reqId;

    // Attach requestId to Logger context if Logger available
    if (typeof Logger !== 'undefined' && Logger.setRequestId) {
      Logger.setRequestId(reqId);
    }

    if (typeof next === 'function') {
      return next(req);
    }

    return req;
  }

  return {
    handle: handle,
    generateId: generateId
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = RequestIdMiddleware;
}
