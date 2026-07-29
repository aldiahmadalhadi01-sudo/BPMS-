/**
 * Body & Paint Management System (BPMS) - Base Controller
 * 
 * Abstract base controller class providing standardized API response formatters,
 * request extraction utilities, and execution timing diagnostics.
 * 
 * @module BaseController
 */

const BaseController = (function () {
  'use strict';

  /**
   * Helper to format HTTP 200 OK success response.
   * 
   * @param {*} [data=null] - Payload data content.
   * @param {string} [message="Success"] - Success message.
   * @param {Object} [meta=null] - Pagination or response metadata.
   * @returns {Object} Standardized JSON response object.
   */
  function success(data, message, meta) {
    if (typeof Response !== 'undefined' && Response.success) {
      return Response.success(data, message, meta);
    }
    return {
      success: true,
      data: data !== undefined ? data : null,
      message: message || 'Success',
      meta: meta || null,
      timestamp: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  /**
   * Helper to format HTTP 201 Created response.
   * 
   * @param {*} [data=null] - Newly created entity data.
   * @param {string} [message="Resource created successfully"] - Success message.
   * @returns {Object}
   */
  function created(data, message) {
    if (typeof Response !== 'undefined' && Response.created) {
      return Response.created(data, message);
    }
    return {
      success: true,
      data: data !== undefined ? data : null,
      message: message || 'Resource created successfully',
      timestamp: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  /**
   * Helper to format HTTP 202 Accepted async task response.
   * 
   * @param {*} [data=null] - Task or job status payload.
   * @param {string} [message="Request accepted for processing"] - Message.
   * @returns {Object}
   */
  function accepted(data, message) {
    return {
      success: true,
      status: 202,
      data: data !== undefined ? data : null,
      message: message || 'Request accepted for processing',
      timestamp: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  /**
   * Helper to format HTTP 204 No Content response.
   * @returns {Object}
   */
  function noContent() {
    return {
      success: true,
      status: 204,
      data: null,
      message: 'No content',
      timestamp: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  /**
   * Helper to throw an explicit AppError subclass or formatted error response.
   * 
   * @param {string} message - Failure message.
   * @param {number} [statusCode=400] - HTTP status code.
   * @param {string} [errorCode='BAD_REQUEST'] - Error code key.
   * @param {Object} [details=null] - Contextual details.
   */
  function fail(message, statusCode, errorCode, details) {
    const code = statusCode || 400;
    if (code === 400 && typeof ValidationError !== 'undefined') {
      throw new ValidationError(message, details);
    }
    if (code === 401 && typeof AuthenticationError !== 'undefined') {
      throw new AuthenticationError(message, details);
    }
    if (code === 403 && typeof AuthorizationError !== 'undefined') {
      throw new AuthorizationError(message, details);
    }
    if (code === 404 && typeof NotFoundError !== 'undefined') {
      throw new NotFoundError(message, details);
    }
    if (code === 409 && typeof ConflictError !== 'undefined') {
      throw new ConflictError(message, details);
    }
    if (code === 422 && typeof BusinessRuleError !== 'undefined') {
      throw new BusinessRuleError(message, details);
    }
    throw new AppError(message, code, errorCode || 'BAD_REQUEST', details);
  }

  /**
   * Throws standardized ValidationError.
   * 
   * @param {Object|Array} details - Field validation error details.
   * @param {string} [message="Validation failed"] - Error message.
   */
  function validationError(details, message) {
    if (typeof ValidationError !== 'undefined') {
      throw new ValidationError(message || 'Validation failed', details);
    }
    fail(message || 'Validation failed', 400, 'VALIDATION_ERROR', details);
  }

  /**
   * Wraps action handler execution in timing diagnostics and audit logging.
   * 
   * @param {string} contextName - Action identifier name.
   * @param {Function} actionFn - Controller action callback.
   * @returns {*} Action result.
   */
  function logExecution(contextName, actionFn) {
    const startTime = Date.now();
    try {
      const result = actionFn();
      const durationMs = Date.now() - startTime;
      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[Controller] ${contextName} executed successfully in ${durationMs}ms`);
      }
      return result;
    } catch (err) {
      const durationMs = Date.now() - startTime;
      if (typeof Logger !== 'undefined' && Logger.error) {
        Logger.error(`[Controller] ${contextName} failed after ${durationMs}ms: ${err.message}`);
      }
      throw err;
    }
  }

  /**
   * Extracts unified request arguments (query params, path parameters, and request body) from request object.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Unified parameters map.
   */
  function extractRequest(req) {
    if (!req) return {};
    const query = req.query || (req.parameter ? req.parameter : {});
    const body = req.body || {};
    const params = req.params || {};

    return Object.assign({}, query, params, body);
  }

  return {
    success: success,
    created: created,
    accepted: accepted,
    noContent: noContent,
    fail: fail,
    validationError: validationError,
    logExecution: logExecution,
    extractRequest: extractRequest
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BaseController;
}
