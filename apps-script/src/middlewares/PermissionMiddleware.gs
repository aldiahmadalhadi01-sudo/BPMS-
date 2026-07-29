/**
 * Body & Paint Management System (BPMS) - Permission Middleware
 * 
 * Enforces Role-Based Access Control (RBAC) against route permission metadata.
 * Validates active user identity roles against required permissions ('ADMIN', 'SERVICE_ADVISOR',
 * 'FOREMAN', 'QC', 'VENDOR', 'MANAGER'). Throws AuthorizationError on violation.
 * 
 * @module PermissionMiddleware
 */

const PermissionMiddleware = (function () {
  'use strict';

  /**
   * System supported user roles enum array.
   */
  const ROLES = {
    ADMIN: 'ADMIN',
    SERVICE_ADVISOR: 'SERVICE_ADVISOR',
    FOREMAN: 'FOREMAN',
    QC: 'QC',
    VENDOR: 'VENDOR',
    MANAGER: 'MANAGER'
  };

  /**
   * Evaluates request user role permissions against endpoint route requirements.
   * 
   * @param {Object} req - Standardized request object containing user or query params.
   * @param {Array<string>} requiredPermissions - List of allowed role names for the route.
   * @param {Function} [next] - Continuation function.
   * @returns {*}
   */
  function check(req, requiredPermissions, next) {
    if (!requiredPermissions || !Array.isArray(requiredPermissions) || requiredPermissions.length === 0) {
      if (typeof next === 'function') return next(req);
      return true;
    }

    const user = req.user || {};
    const queryRole = req.query ? (req.query.userRole || req.query.role) : null;
    const bodyRole = req.body ? (req.body.userRole || req.body.role) : null;
    const activeRole = String(user.role || queryRole || bodyRole || 'GUEST').toUpperCase();

    // ADMIN superuser bypass
    if (activeRole === ROLES.ADMIN) {
      if (typeof next === 'function') return next(req);
      return true;
    }

    const hasPermission = requiredPermissions.some(perm => String(perm).toUpperCase() === activeRole);

    if (!hasPermission) {
      if (typeof Logger !== 'undefined' && Logger.warn) {
        Logger.warn(`[PermissionMiddleware] Access denied for user role '${activeRole}'. Required: [${requiredPermissions.join(', ')}]`);
      }
      if (typeof AuthorizationError !== 'undefined') {
        throw new AuthorizationError(`Role '${activeRole}' is not authorized to perform this operation. Required: [${requiredPermissions.join(', ')}]`, {
          activeRole: activeRole,
          requiredPermissions: requiredPermissions
        });
      }
      throw new Error(`Forbidden: Role '${activeRole}' lacks required permissions`);
    }

    if (typeof next === 'function') {
      return next(req);
    }
    return true;
  }

  return {
    ROLES: ROLES,
    check: check
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PermissionMiddleware;
}
