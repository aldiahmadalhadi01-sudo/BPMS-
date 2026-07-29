/**
 * Body & Paint Management System (BPMS) - Base Service
 * 
 * Abstract base service layer providing script concurrency lock transactions,
 * operational audit trail logging, array pagination utilities, and domain business rule assertions.
 * Services return plain JS objects and NEVER return HTTP output objects directly.
 * 
 * @module BaseService
 */

const BaseService = (function () {
  'use strict';

  const DEFAULT_LOCK_TIMEOUT_MS = 10000; // 10 seconds

  /**
   * Executes a state-mutating operation within a concurrency script lock wrapper.
   * 
   * @param {Function} operationFn - Callback function containing business logic.
   * @param {string} [lockName="GLOBAL_MUTATION_LOCK"] - Lock label context.
   * @param {number} [timeoutMs=10000] - Maximum lock wait timeout in milliseconds.
   * @returns {*} Result of operationFn execution.
   */
  function transaction(operationFn, lockName, timeoutMs) {
    if (typeof operationFn !== 'function') {
      throw new Error('[BaseService] transaction requires a callback function');
    }

    const name = lockName || 'GLOBAL_MUTATION_LOCK';
    const waitMs = typeof timeoutMs === 'number' ? timeoutMs : DEFAULT_LOCK_TIMEOUT_MS;
    
    let lock = null;
    let lockAcquired = false;

    try {
      if (typeof LockService !== 'undefined' && LockService.getScriptLock) {
        lock = LockService.getScriptLock();
        lockAcquired = lock.tryLock(waitMs);
        if (!lockAcquired) {
          if (typeof ConflictError !== 'undefined') {
            throw new ConflictError(`System busy. Concurrency lock '${name}' could not be acquired within ${waitMs}ms`);
          }
          throw new Error(`Concurrency lock '${name}' timeout`);
        }
      }

      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[BaseService] Lock '${name}' acquired. Executing transactional operation.`);
      }

      const result = operationFn();
      return result;
    } catch (err) {
      if (typeof Logger !== 'undefined' && Logger.error) {
        Logger.error(`[BaseService] Transaction failed under lock '${name}': ${err.message}`);
      }
      throw err;
    } finally {
      if (lock && lockAcquired) {
        try {
          lock.releaseLock();
          if (typeof Logger !== 'undefined' && Logger.info) {
            Logger.info(`[BaseService] Lock '${name}' released successfully.`);
          }
        } catch (releaseErr) {
          // Ignore lock release warnings
        }
      }
    }
  }

  /**
   * Logs a domain operational audit trail record.
   * 
   * @param {string} action - Audit action code (e.g. 'JOB_ADVANCED', 'QC_PASSED').
   * @param {string} [userId='SYSTEM'] - Actor user identifier.
   * @param {string} [entityType='SYSTEM'] - Entity context category.
   * @param {string} [entityId='N/A'] - Specific record primary key ID.
   * @param {Object} [details={}] - Additional metadata snapshot.
   */
  function audit(action, userId, entityType, entityId, details) {
    const user = userId || 'SYSTEM';
    const entity = entityType || 'SYSTEM';
    const id = entityId || 'N/A';
    const metadata = details || {};

    if (typeof Logger !== 'undefined' && Logger.audit) {
      Logger.audit(action, user, entity, id, metadata);
    } else if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[AUDIT] ${action} by ${user} on ${entity}:${id}`);
    }
  }

  /**
   * Client-side array pagination helper.
   * 
   * @param {Array<Object>} records - Plain JavaScript records array.
   * @param {number} [page=1] - 1-indexed page number.
   * @param {number} [limit=20] - Page record size limit.
   * @returns {Object} { data: Array<Object>, total: number, page: number, limit: number, totalPages: number }
   */
  function paginate(records, page, limit) {
    const list = Array.isArray(records) ? records : [];
    const p = Math.max(1, parseInt(page || 1, 10));
    const l = Math.max(1, parseInt(limit || 20, 10));
    const offset = (p - 1) * l;
    
    const paginatedData = list.slice(offset, offset + l);
    const total = list.length;
    const totalPages = Math.ceil(total / l) || 1;

    return {
      data: paginatedData,
      total: total,
      page: p,
      limit: l,
      totalPages: totalPages
    };
  }

  /**
   * Asserts a domain business rule condition. Throws BusinessRuleError if condition resolves to false.
   * 
   * @param {boolean|*} condition - Condition expression that must evaluate to true.
   * @param {string} message - Error message if rule validation fails.
   * @param {Object} [details=null] - Violation metadata details.
   */
  function validateBusinessRule(condition, message, details) {
    if (!condition) {
      if (typeof BusinessRuleError !== 'undefined') {
        throw new BusinessRuleError(message || 'Operational business rule condition violated', details);
      }
      throw new Error(message || 'Operational business rule condition violated');
    }
  }

  return {
    transaction: transaction,
    audit: audit,
    paginate: paginate,
    validateBusinessRule: validateBusinessRule
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BaseService;
}
