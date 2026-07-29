/**
 * Body & Paint Management System (BPMS) - Validation Error
 * 
 * Thrown when request payload parameters or query arguments fail validation rules.
 * Status: 400 Bad Request
 * 
 * @module ValidationError
 */

class ValidationError extends AppError {
  /**
   * @param {string} [message='Validation failed'] - Error message.
   * @param {Object|Array} [details=null] - Detailed validation field errors.
   */
  constructor(message, details) {
    super(message || 'Request validation failed', 400, 'VALIDATION_ERROR', details);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ValidationError;
}
