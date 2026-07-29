/**
 * Body & Paint Management System (BPMS) - Conflict Error
 * 
 * Thrown when operation conflicts with current state of resource (e.g. duplicate key or concurrency lock).
 * Status: 409 Conflict
 * 
 * @module ConflictError
 */

class ConflictError extends AppError {
  /**
   * @param {string} [message='Resource conflict'] - Error message.
   * @param {Object} [details=null] - Details.
   */
  constructor(message, details) {
    super(message || 'The request could not be completed due to a resource state conflict', 409, 'CONFLICT', details);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ConflictError;
}
