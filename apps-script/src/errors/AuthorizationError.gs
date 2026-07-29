/**
 * Body & Paint Management System (BPMS) - Authorization Error
 * 
 * Thrown when authenticated user lacks required role permissions for an endpoint.
 * Status: 403 Forbidden
 * 
 * @module AuthorizationError
 */

class AuthorizationError extends AppError {
  /**
   * @param {string} [message='Access denied'] - Error message.
   * @param {Object} [details=null] - Role/Permission details.
   */
  constructor(message, details) {
    super(message || 'You do not have permission to execute this operation', 403, 'FORBIDDEN', details);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AuthorizationError;
}
