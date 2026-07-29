/**
 * Body & Paint Management System (BPMS) - Central Middleware Suite
 * 
 * Provides request pipeline middlewares including JWT Authentication, Role-Based
 * Access Control (RBAC), input sanitization, and LockService execution wrappers.
 * 
 * @module Middleware
 */

const Middleware = (function () {
  'use strict';

  /**
   * Simple Base64 URL decoding helper for JWT parsing in Google Apps Script.
   * @private
   * @param {string} input - Base64URL encoded string.
   * @returns {string} Decoded plain string.
   */
  function base64UrlDecode(input) {
    let base64 = input.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }
    const decodedBytes = Utilities.base64Decode(base64);
    return Utilities.newBlob(decodedBytes).getDataAsString();
  }

  /**
   * Validates and decodes JWT Bearer token using Google Apps Script HMAC SHA-256.
   * Why: Authenticates requests statelessly without extra database lookups on every API call.
   * 
   * @private
   * @param {string} tokenString - Raw JWT string.
   * @returns {Object|null} Decoded token payload or null if invalid/expired.
   */
  function verifyJwtToken(tokenString) {
    if (!tokenString || typeof tokenString !== 'string') return null;
    const parts = tokenString.split('.');
    if (parts.length !== 3) return null;

    const headerStr = parts[0];
    const payloadStr = parts[1];
    const signatureStr = parts[2];

    const secret = Config.getProperty('JWT_SECRET', Config.DEFAULTS.JWT_SECRET);
    const expectedSig = Utilities.computeHmacSha256Signature(
      headerStr + '.' + payloadStr,
      secret,
      Utilities.Charset.UTF_8
    );
    const expectedSigBase64Url = Utilities.base64EncodeWebSafe(expectedSig).replace(/=/g, '');

    if (signatureStr !== expectedSigBase64Url) {
      return null; // Signature mismatch
    }

    const payloadJson = base64UrlDecode(payloadStr);
    const payload = Utils.safeJsonParse(payloadJson, null);
    if (!payload) return null;

    // Check token expiry
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < nowSeconds) {
      return null; // Token expired
    }

    return payload;
  }

  /**
   * Authentication Middleware: Verifies presence and validity of JWT Bearer token.
   * Why: Protects secured endpoints and attaches user state to request context.
   * 
   * @param {Object} req - Standardized request DTO.
   * @param {Function} next - Pipeline continuation callback.
   * @returns {Object|void} Unauthenticated error response or calls next().
   */
  function authenticate(req, next) {
    let token = null;
    if (req.headers && req.headers['authorization']) {
      const authHeader = req.headers['authorization'];
      if (authHeader.indexOf('Bearer ') === 0) {
        token = authHeader.substring(7).trim();
      }
    }
    if (!token && req.query && req.query.token) {
      token = req.query.token;
    }
    if (!token && req.body && req.body.token) {
      token = req.body.token;
    }

    if (!token) {
      return Response.unauthorized('Authentication token is required', Config.ERROR_CODES.AUTH_INVALID_TOKEN, { requestId: req.requestId });
    }

    const decodedUser = verifyJwtToken(token);
    if (!decodedUser) {
      return Response.unauthorized('Invalid or expired authentication token', Config.ERROR_CODES.AUTH_EXPIRED_TOKEN, { requestId: req.requestId });
    }

    // Attach user payload to request context
    req.user = decodedUser;
    next();
  }

  /**
   * Authorization Middleware Factory: Enforces Role-Based Access Control (RBAC).
   * Why: Restricts sensitive actions (e.g. Master Data update, QC Sign-off) to permitted roles.
   * 
   * @param {Array<string>} allowedRoles - Allowed role code array (e.g. ['SYSTEM_ADMIN', 'WORKSHOP_MGR']).
   * @returns {Function} Middleware function.
   */
  function authorize(allowedRoles) {
    return function (req, next) {
      if (!req.user) {
        return Response.unauthorized('User identity not established', Config.ERROR_CODES.AUTH_INVALID_TOKEN, { requestId: req.requestId });
      }

      const userRole = req.user.roleCode || req.user.role;
      if (!userRole) {
        return Response.forbidden('User does not have an assigned role', { requestId: req.requestId });
      }

      // System Admin bypasses all role restrictions
      if (userRole === 'SYSTEM_ADMIN' || userRole === 'SUPER_ADMIN') {
        return next();
      }

      if (allowedRoles.indexOf(userRole) === -1) {
        Logger.warn(`[RBAC] Access denied for user ${req.user.userId} with role ${userRole}. Required: ${allowedRoles.join(', ')}`);
        return Response.forbidden(`Role '${userRole}' is not authorized for this action`, { requestId: req.requestId });
      }

      next();
    };
  }

  /**
   * Input Sanitization Middleware: Cleans string inputs across query and body objects.
   * Why: Prevents formula injection (=, +, -, @) and XSS in Google Sheets backend.
   * 
   * @param {Object} req - Request object.
   * @param {Function} next - Continuation callback.
   */
  function sanitizeRequest(req, next) {
    if (req.query) {
      Object.keys(req.query).forEach(key => {
        if (typeof req.query[key] === 'string') {
          req.query[key] = Utils.sanitizeInput(req.query[key]);
        }
      });
    }

    if (req.body && typeof req.body === 'object') {
      const sanitizeObj = function (obj) {
        Object.keys(obj).forEach(k => {
          if (typeof obj[k] === 'string') {
            obj[k] = Utils.sanitizeInput(obj[k]);
          } else if (obj[k] && typeof obj[k] === 'object') {
            sanitizeObj(obj[k]);
          }
        });
      };
      sanitizeObj(req.body);
    }

    next();
  }

  /**
   * LockService Execution Wrapper: Wraps handler inside an isolated Google Apps Script script lock.
   * Why: Guarantees concurrency safety during stage transitions, job creation, and QC submissions.
   * 
   * @param {Function|string} lockKeyResolver - Function or static key resolving lock identifier.
   * @param {number} [timeoutMs=10000] - Lock timeout duration in milliseconds.
   * @returns {Function} Middleware wrapper function.
   */
  function withLock(lockKeyResolver, timeoutMs) {
    const lockTimeout = timeoutMs || Config.DEFAULTS.LOCK_TIMEOUT_MS;
    return function (req, next) {
      const lock = LockService.getScriptLock();
      const lockKey = typeof lockKeyResolver === 'function' ? lockKeyResolver(req) : (lockKeyResolver || 'GLOBAL_BPMS_LOCK');

      try {
        const acquired = lock.tryLock(lockTimeout);
        if (!acquired) {
          Logger.warn(`[LockService] Failed to acquire lock '${lockKey}' within ${lockTimeout}ms`);
          return Response.unprocessableEntity(
            `Resource busy. Another operation is currently processing on '${lockKey}'. Please retry.`,
            Config.ERROR_CODES.LOCK_ACQUISITION_FAILED,
            null,
            { requestId: req.requestId }
          );
        }

        Logger.debug(`[LockService] Lock '${lockKey}' acquired successfully`);
        return next();
      } finally {
        try {
          lock.releaseLock();
          Logger.debug(`[LockService] Lock '${lockKey}' released`);
        } catch (e) {
          // Lock might have already auto-released
        }
      }
    };
  }

  return {
    authenticate: authenticate,
    authorize: authorize,
    sanitizeRequest: sanitizeRequest,
    withLock: withLock,
    verifyJwtToken: verifyJwtToken
  };
})();
