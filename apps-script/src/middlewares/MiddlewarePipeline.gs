/**
 * Body & Paint Management System (BPMS) - Middleware Execution Pipeline
 * 
 * Orchestrates sequential execution of request processing middlewares in strict order:
 * 1. RequestIdMiddleware (Assign unique Request ID)
 * 2. LoggerMiddleware (Log incoming request arrival and timing)
 * 3. RateLimiterMiddleware (Validate request rate window quota)
 * 4. AuthMiddleware (Enforce JWT Bearer token authentication)
 * 5. PermissionMiddleware (Enforce Role-Based Access Control)
 * 6. ValidationMiddleware (Validate request body/query DTO schema)
 * 7. Controller Execution (Invoke target controller action handler)
 * 
 * Execution stops immediately if any middleware throws an AppError or Exception.
 * 
 * @module MiddlewarePipeline
 */

const MiddlewarePipeline = (function () {
  'use strict';

  /**
   * Executes the strict 7-stage middleware pipeline for an incoming request.
   * 
   * @param {Object} req - Standardized request object DTO.
   * @param {Object} routeMatch - Matched route metadata containing { route, params }.
   * @returns {*} Result of the controller action execution.
   * @throws {AppError|Error} Immediately bubbles thrown middleware or controller errors.
   */
  function execute(req, routeMatch) {
    const route = routeMatch.route || routeMatch;
    req.params = routeMatch.params || req.params || {};

    // Retrieve composed middleware pipeline handlers from MiddlewareManager
    const pipelineSteps = typeof MiddlewareManager !== 'undefined' && MiddlewareManager.getPipelineForRoute
      ? MiddlewareManager.getPipelineForRoute(route)
      : getDefaultPipeline(route);

    let currentIdx = 0;
    let result = null;

    /**
     * Recursive next step executor.
     * Stops execution immediately on thrown exception.
     */
    function next(index) {
      if (index >= pipelineSteps.length) {
        return;
      }

      const handler = pipelineSteps[index];
      if (typeof handler === 'function') {
        result = handler(req, function () {
          return next(index + 1);
        });
      }
    }

    // Begin execution at stage 0
    next(0);

    return result;
  }

  /**
   * Fallback direct pipeline builder if MiddlewareManager is omitted.
   * @private
   * @param {Object} route - Route definition metadata.
   * @returns {Array<Function>} Array of middleware functions ending with controller action.
   */
  function getDefaultPipeline(route) {
    const steps = [];

    // Stage 1: RequestIdMiddleware
    steps.push(function (req, next) {
      if (typeof RequestIdMiddleware !== 'undefined' && RequestIdMiddleware.handle) {
        RequestIdMiddleware.handle(req);
      }
      return next();
    });

    // Stage 2: LoggerMiddleware
    steps.push(function (req, next) {
      const startTime = Date.now();
      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[Pipeline] Starting [${req.method}] ${req.path} (requestId: ${req.requestId})`);
      }
      const res = next();
      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[Pipeline] Finished [${req.method}] ${req.path} in ${Date.now() - startTime}ms`);
      }
      return res;
    });

    // Stage 3: RateLimiterMiddleware
    steps.push(function (req, next) {
      if (typeof RateLimiter !== 'undefined' && RateLimiter.middleware) {
        RateLimiter.middleware(req);
      }
      return next();
    });

    // Stage 4: AuthMiddleware
    steps.push(function (req, next) {
      if (route.requiresAuth !== false) {
        if (typeof Middleware !== 'undefined' && Middleware.authenticate) {
          Middleware.authenticate(req, next);
          return;
        }
      }
      return next();
    });

    // Stage 5: PermissionMiddleware
    steps.push(function (req, next) {
      if (route.permissions && route.permissions.length > 0) {
        if (typeof PermissionMiddleware !== 'undefined' && PermissionMiddleware.check) {
          PermissionMiddleware.check(req, route.permissions);
        }
      }
      return next();
    });

    // Stage 6: ValidationMiddleware
    steps.push(function (req, next) {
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

    // Stage 7: Controller Action Execution
    steps.push(function (req) {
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
          throw new NotFoundError(`Controller action '${route.action}' not callable on ${typeof route.controller === 'string' ? route.controller : 'Controller'}`);
        }
        throw new Error(`Controller action '${route.action}' not found`);
      }
    });

    return steps;
  }

  return {
    execute: execute
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MiddlewarePipeline;
}
