/**
 * Body & Paint Management System (BPMS) - Not Found Error
 * 
 * Thrown when requested resource, endpoint, or database record is not found.
 * Status: 404 Not Found
 * 
 * @module NotFoundError
 */

class NotFoundError extends AppError {
  /**
   * @param {string} [message='Resource not found'] - Error message.
   * @param {Object} [details=null] - Contextual details.
   */
  constructor(message, details) {
    super(message || 'The requested resource or endpoint was not found', 404, 'NOT_FOUND', details);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = NotFoundError;
}
