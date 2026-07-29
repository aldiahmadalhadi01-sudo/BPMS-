/**
 * Body & Paint Management System (BPMS) - Authentication Error
 * 
 * Thrown when request authentication credentials or Bearer tokens are missing, invalid, or expired.
 * Status: 401 Unauthorized
 * 
 * @module AuthenticationError
 */

class AuthenticationError extends AppError {
  /**
   * @param {string} [message='Authentication required'] - Error message.
   * @param {Object} [details=null] - Additional details.
   */
  constructor(message, details) {
    super(message || 'Authentication token is invalid, expired, or missing', 401, 'UNAUTHENTICATED', details);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AuthenticationError;
}
