/**
 * Body & Paint Management System (BPMS) - Audit Trail Repository
 * 
 * Manages system audit logs in SYSTEM_AUDIT_LOG sheet. Automatically logs:
 * INSERT, UPDATE, DELETE, LOGIN, LOGOUT, FAILED TRANSACTION, PERMISSION DENIED.
 * Stores: Timestamp, Request ID, User, Module, Action, Old Value, New Value, Status.
 * 
 * @module AuditRepository
 */

const AuditRepository = (function () {
  'use strict';

  const sheetName = typeof Config !== 'undefined' && Config.SHEETS && Config.SHEETS.SYSTEM_AUDIT_LOG
    ? Config.SHEETS.SYSTEM_AUDIT_LOG
    : 'SYSTEM_AUDIT_LOG';

  const repo = BaseRepository.create(sheetName, 'auditId', { cacheTtlSeconds: 60 });

  /**
   * Logs an audit trail event payload.
   * 
   * @param {Object} auditEntry - { userId, username, requestId, module, action, oldValue, newValue, status, remarks }
   * @returns {Object} Created audit record.
   */
  function log(auditEntry) {
    if (!auditEntry) return null;

    try {
      // Resolve execution context variables if not provided
      let currentUserId = auditEntry.userId || auditEntry.user;
      let currentUsername = auditEntry.username;
      let reqId = auditEntry.requestId;

      if (typeof DataContext !== 'undefined' && DataContext.get) {
        const ctx = DataContext.get();
        if (ctx) {
          if (!currentUserId && ctx.user) currentUserId = ctx.user.userId || ctx.user.id;
          if (!currentUsername && ctx.user) currentUsername = ctx.user.username || ctx.user.name;
          if (!reqId) reqId = ctx.requestId;
        }
      }

      const payload = {
        auditId: typeof Utils !== 'undefined' && Utils.generateRequestId ? Utils.generateRequestId().replace('req-', 'aud_') : `aud_${Date.now()}_${Math.floor(Math.random()*1000)}`,
        timestamp: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString(),
        requestId: reqId || 'N/A',
        userId: currentUserId || 'SYSTEM',
        username: currentUsername || 'SYSTEM',
        module: auditEntry.module || 'GENERAL',
        action: String(auditEntry.action || 'EVENT').toUpperCase(),
        oldValue: auditEntry.oldValue ? (typeof auditEntry.oldValue === 'object' ? JSON.stringify(auditEntry.oldValue) : String(auditEntry.oldValue)) : '',
        newValue: auditEntry.newValue ? (typeof auditEntry.newValue === 'object' ? JSON.stringify(auditEntry.newValue) : String(auditEntry.newValue)) : '',
        status: auditEntry.status || 'SUCCESS',
        remarks: auditEntry.remarks || '',
        createdAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
      };

      return repo.save(payload);
    } catch (err) {
      if (typeof Logger !== 'undefined' && Logger.warn) {
        Logger.warn(`[AuditRepository] Failed to write audit log: ${err.message}`);
      }
      return null;
    }
  }

  /**
   * Logs a failed transaction audit entry.
   * 
   * @param {string} transactionId 
   * @param {Error|string} error 
   * @param {Object} [context] 
   */
  function logFailedTransaction(transactionId, error, context) {
    const errorMsg = error && error.message ? error.message : String(error);
    return log({
      module: 'TRANSACTION_MANAGER',
      action: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.AUDIT_ACTION.FAILED_TRANSACTION : 'FAILED_TRANSACTION',
      oldValue: { transactionId: transactionId, context: context },
      newValue: { error: errorMsg },
      status: 'FAILED',
      remarks: `Transaction '${transactionId}' failed and rolled back: ${errorMsg}`
    });
  }

  /**
   * Logs a permission denied access attempt.
   * 
   * @param {string} resource 
   * @param {Array<string>} requiredPermissions 
   */
  function logPermissionDenied(resource, requiredPermissions) {
    return log({
      module: 'SECURITY',
      action: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.AUDIT_ACTION.PERMISSION_DENIED : 'PERMISSION_DENIED',
      newValue: { resource: resource, requiredPermissions: requiredPermissions },
      status: 'DENIED',
      remarks: `Permission denied for resource '${resource}'`
    });
  }

  /**
   * Logs user authentication event (LOGIN or LOGOUT).
   * 
   * @param {string} userId 
   * @param {string} username 
   * @param {string} type - 'LOGIN' or 'LOGOUT'
   * @param {boolean} success 
   */
  function logAuthEvent(userId, username, type, success) {
    return log({
      userId: userId,
      username: username,
      module: 'AUTH',
      action: String(type).toUpperCase(),
      status: success ? 'SUCCESS' : 'FAILED',
      remarks: `User ${type} attempt: ${success ? 'Successful' : 'Failed'}`
    });
  }

  /**
   * Retrieves recent audit entries for admin monitoring.
   * 
   * @param {Object} [filter] 
   * @param {Object} [params] 
   */
  function findRecentLogs(filter, params) {
    const qParams = params || { page: 1, limit: 100, sortBy: 'timestamp', sortOrder: 'DESC' };
    return repo.findAll(filter, qParams);
  }

  return {
    log: log,
    logFailedTransaction: logFailedTransaction,
    logPermissionDenied: logPermissionDenied,
    logAuthEvent: logAuthEvent,
    findRecentLogs: findRecentLogs,
    findAll: repo.findAll,
    findById: repo.findById
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AuditRepository;
}
