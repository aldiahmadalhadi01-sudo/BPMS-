/**
 * Body & Paint Management System (BPMS) - Base Application Error
 * 
 * Abstract base class for typed system errors. Encapsulates HTTP status code,
 * error code, contextual details, request identifier, and timestamp.
 * 
 * @module AppError
 */

class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message.
   * @param {number} [statusCode=500] - HTTP status code.
   * @param {string} [errorCode='INTERNAL_SERVER_ERROR'] - Machine-readable error code.
   * @param {Object|Array} [details=null] - Additional contextual error details or validation errors.
   */
  constructor(message, statusCode, errorCode, details) {
    super(message || 'An unexpected application error occurred');
    this.name = this.constructor.name;
    this.statusCode = statusCode || 500;
    this.errorCode = errorCode || 'INTERNAL_SERVER_ERROR';
    this.details = details || null;
    this.timestamp = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
    this.requestId = null;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Attaches request identifier to the error instance.
   * @param {string} reqId 
   * @returns {AppError}
   */
  setRequestId(reqId) {
    this.requestId = reqId;
    return this;
  }

  /**
   * Serializes error to standard API response payload object.
   * @returns {Object}
   */
  toResponsePayload() {
    return {
      success: false,
      error: {
        name: this.name,
        message: this.message,
        code: this.errorCode,
        status: this.statusCode,
        details: this.details,
        timestamp: this.timestamp,
        requestId: this.requestId
      }
    };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AppError;
}
