/**
 * Body & Paint Management System (BPMS) - Middleware Manager
 * 
 * Central registry and factory managing global and route-level middlewares.
 * Constructs and encapsulates the ordered 7-stage middleware pipeline array for Route execution:
 * 1. Request ID Generation
 * 2. Logging & Audit Context
 * 3. Rate Limiting Check
 * 4. Authentication Check
 * 5. Permission & RBAC Authorization
 * 6. DTO Schema Validation
 * 7. Target Controller Invocation
 * 
 * @module MiddlewareManager
 */

const MiddlewareManager = (function () {
  'use strict';

  /**
   * Registered global middlewares list.
   * @type {Array<Function>}
   */
  const globalMiddlewares = [];

  /**
   * Registers a custom global middleware function into the application stack.
   * 
   * @param {Function} middlewareFn - Middleware handler function (req, next).
   */
  function registerGlobal(middlewareFn) {
    if (typeof middlewareFn === 'function') {
      globalMiddlewares.push(middlewareFn);
    }
  }

  /**
   * Generates and returns the strict 7-stage execution pipeline array for a route definition.
   * 
   * @param {Object} route - Matched route metadata object.
   * @returns {Array<Function>} Ordered list of middleware step functions.
   */
  function getPipelineForRoute(route) {
    const pipeline = [];

    // Stage 1: Request ID Middleware
    pipeline.push(function stageRequestId(req, next) {
      if (typeof RequestIdMiddleware !== 'undefined' && RequestIdMiddleware.handle) {
        RequestIdMiddleware.handle(req);
      } else {
        req.requestId = req.requestId || `req_${Date.now()}`;
      }
      return next();
    });

    // Stage 2: Logger & Performance Measurement Middleware
    pipeline.push(function stageLogger(req, next) {
      const startTime = Date.now();
      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[MiddlewareManager] Execution started: [${req.method}] ${req.path} (requestId: ${req.requestId})`);
      }
      const result = next();
      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[MiddlewareManager] Execution completed: [${req.method}] ${req.path} in ${Date.now() - startTime}ms`);
      }
      return result;
    });

    // Stage 3: Sliding Window Rate Limiter Middleware
    pipeline.push(function stageRateLimiter(req, next) {
      if (typeof RateLimiter !== 'undefined' && RateLimiter.middleware) {
        RateLimiter.middleware(req);
      }
      return next();
    });

    // Stage 4: Authentication Middleware (JWT Bearer Token Verification)
    pipeline.push(function stageAuth(req, next) {
      if (route.requiresAuth !== false) {
        if (typeof Middleware !== 'undefined' && Middleware.authenticate) {
          Middleware.authenticate(req, next);
          return;
        }
      }
      return next();
    });

    // Stage 5: Role-Based Access Control (RBAC) Permission Middleware
    pipeline.push(function stagePermissions(req, next) {
      if (route.permissions && Array.isArray(route.permissions) && route.permissions.length > 0) {
        if (typeof PermissionMiddleware !== 'undefined' && PermissionMiddleware.check) {
          PermissionMiddleware.check(req, route.permissions);
        }
      }
      return next();
    });

    // Stage 6: Input Payload Validation Middleware
    pipeline.push(function stageValidation(req, next) {
      if (route.validator) {
        let validatorFn = route.validator;
        if (typeof validatorFn === 'string' && typeof globalThis !== 'undefined') {
          const parts = validatorFn.split('.');
          if (parts.length === 2 && globalThis[parts[0]]) {
            validatorFn = globalThis[parts[0]][parts[1]];
          } else if (globalThis[validatorFn]) {
            validatorFn = globalThis[validatorFn];
          }
        }
        if (typeof validatorFn === 'function') {
          validatorFn(req);
        }
      }
      return next();
    });

    // Append registered global custom middlewares
    globalMiddlewares.forEach(fn => {
      pipeline.push(function stageCustomGlobal(req, next) {
        return fn(req, next);
      });
    });

    // Stage 7: Target Controller Action Handler Invocation
    pipeline.push(function stageControllerAction(req) {
      let controllerObj = route.controller;
      if (typeof controllerObj === 'string' && typeof globalThis !== 'undefined' && globalThis[controllerObj]) {
        controllerObj = globalThis[controllerObj];
      }

      if (typeof controllerObj === 'function') {
        return controllerObj(req);
      } else if (controllerObj && typeof controllerObj[route.action] === 'function') {
        return controllerObj[route.action](req);
      } else if (typeof route.action === 'function') {
        return route.action(req);
      } else {
        if (typeof NotFoundError !== 'undefined') {
          throw new NotFoundError(`Target action '${route.action}' is not callable on controller '${typeof route.controller === 'string' ? route.controller : 'Controller'}'`);
        }
        throw new Error(`Controller action '${route.action}' not found`);
      }
    });

    return pipeline;
  }

  return {
    registerGlobal: registerGlobal,
    getPipelineForRoute: getPipelineForRoute
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MiddlewareManager;
}
