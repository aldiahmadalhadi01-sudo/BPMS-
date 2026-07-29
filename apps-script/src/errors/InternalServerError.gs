/**
 * Body & Paint Management System (BPMS) - Internal Server Error
 * 
 * Thrown for uncaught server-side runtime exceptions. Masks internal stack details in production.
 * Status: 500 Internal Server Error
 * 
 * @module InternalServerError
 */

class InternalServerError extends AppError {
  /**
   * @param {string} [message='Internal server error'] - Error message.
   * @param {Object} [details=null] - Contextual details.
   */
  constructor(message, details) {
    super(message || 'An internal system error occurred while processing your request', 500, 'INTERNAL_SERVER_ERROR', details);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = InternalServerError;
}
