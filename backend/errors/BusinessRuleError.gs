/**
 * Body & Paint Management System (BPMS) - Business Rule Error
 * 
 * Thrown when domain business rule validation checks fail (e.g., advancing repair stage without passing QC).
 * Status: 422 Unprocessable Entity
 * 
 * @module BusinessRuleError
 */

class BusinessRuleError extends AppError {
  /**
   * @param {string} [message='Business rule violation'] - Error message.
   * @param {Object} [details=null] - Violation context.
   */
  constructor(message, details) {
    super(message || 'The request violates an active BPMS operational business rule', 422, 'BUSINESS_RULE_VIOLATION', details);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BusinessRuleError;
}
