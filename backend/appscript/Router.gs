/**
 * Body & Paint Management System (BPMS) - Central Request Router
 * 
 * Serves as the primary entry point and request dispatcher for Google Apps Script
 * Web App execution (doGet and doPost). Normalizes request payloads, assigns unique request IDs,
 * executes middleware pipelines, checks RouteRegistry, and delegates execution to Controllers
 * with ErrorHandler top-level boundaries.
 * 
 * @module Router
 */

const Router = (function () {
  'use strict';

  /**
   * Internal legacy route lookup tables grouped by HTTP method for backward compatibility.
   * @private
   */
  const legacyRoutes = {
    GET: {},
    POST: {},
    PUT: {},
    DELETE: {}
  };

  /**
   * Global middleware chain executed on every request before route handling.
   * @private
   */
  const globalMiddlewares = [];

  /**
   * Registers a global middleware function into the execution pipeline.
   * 
   * @param {Function} middlewareFn - Middleware function (req, next).
   */
  function use(middlewareFn) {
    if (typeof middlewareFn === 'function') {
      globalMiddlewares.push(middlewareFn);
    }
  }

  /**
   * Legacy route registration helper (for backward compatibility).
   * 
   * @param {string} method - HTTP Method ('GET' | 'POST' | 'PUT' | 'DELETE').
   * @param {string} action - Action identifier (e.g. 'auth/login', 'jobs/advance-stage').
   * @param {Array<Function>|Function} handlers - Middleware list and final handler function.
   */
  function register(method, action, handlers) {
    const upperMethod = (method || 'GET').toUpperCase();
    if (!legacyRoutes[upperMethod]) {
      legacyRoutes[upperMethod] = {};
    }
    const handlerList = Array.isArray(handlers) ? handlers : [handlers];
    legacyRoutes[upperMethod][action] = handlerList;

    // Also register in central RouteRegistry for unified path resolution
    if (typeof RouteRegistry !== 'undefined' && RouteRegistry.register) {
      const path = action.startsWith('/') ? action : '/' + action;
      const mainHandler = handlerList[handlerList.length - 1];
      RouteRegistry.register(upperMethod, path, mainHandler, 'invoke', { requiresAuth: false });
    }
  }

  /**
   * Shorthand helper for registering GET routes.
   * @param {string} action 
   * @param {...Function} handlers 
   */
  function get(action, ...handlers) {
    register('GET', action, handlers);
  }

  /**
   * Shorthand helper for registering POST routes.
   * @param {string} action 
   * @param {...Function} handlers 
   */
  function post(action, ...handlers) {
    register('POST', action, handlers);
  }

  /**
   * Shorthand helper for registering PUT routes.
   * @param {string} action 
   * @param {...Function} handlers 
   */
  function put(action, ...handlers) {
    register('PUT', action, handlers);
  }

  /**
   * Shorthand helper for registering DELETE routes.
   * @param {string} action 
   * @param {...Function} handlers 
   */
  function del(action, ...handlers) {
    register('DELETE', action, handlers);
  }

  /**
   * Parses raw Google Apps Script HTTP request event object into standardized Request DTO.
   * 
   * @private
   * @param {Object} e - Raw GAS event object from doGet(e) or doPost(e).
   * @param {string} httpMethod - Inferred HTTP method.
   * @returns {Object} Normalized Request object.
   */
  function parseRequest(e, httpMethod) {
    e = e || {};
    const parameters = e.parameter || {};
    
    // Support HTTP method overriding via query parameter (_method=PUT)
    const effectiveMethod = (parameters._method || httpMethod || 'GET').toUpperCase();
    const action = parameters.action || parameters.path || 'health';
    const path = action.startsWith('/') ? action : '/' + action;

    let body = {};
    if (e.postData && e.postData.contents) {
      if (typeof Utils !== 'undefined' && Utils.safeJsonParse) {
        body = Utils.safeJsonParse(e.postData.contents, {});
      } else {
        try { body = JSON.parse(e.postData.contents); } catch (err) { body = {}; }
      }
    }

    const headers = {};
    if (parameters.token) {
      headers['authorization'] = 'Bearer ' + parameters.token;
    } else if (body.token) {
      headers['authorization'] = 'Bearer ' + body.token;
    }

    const req = {
      method: effectiveMethod,
      path: path,
      action: action,
      query: parameters,
      params: {},
      body: body,
      headers: headers,
      user: null,
      requestId: null,
      rawEvent: e
    };

    // Run RequestIdMiddleware to attach unique requestId
    if (typeof RequestIdMiddleware !== 'undefined' && RequestIdMiddleware.handle) {
      RequestIdMiddleware.handle(req);
    } else if (typeof Utils !== 'undefined' && Utils.generateRequestId) {
      req.requestId = Utils.generateRequestId();
    } else {
      req.requestId = `req_${Date.now()}`;
    }

    return req;
  }

  /**
   * Main request dispatcher. Resolves route, executes middleware pipeline, calls Controller action,
   * and delegates exception handling to ErrorHandler.
   * 
   * @param {Object} e - GAS event object.
   * @param {string} httpMethod - Inferred HTTP method.
   * @returns {GoogleAppsScript.Content.TextOutput} Web App JSON HTTP response.
   */
  function dispatch(e, httpMethod) {
    let req;
    try {
      req = parseRequest(e, httpMethod);

      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[Router] Incoming [${req.method}] request for path: '${req.path}' (requestId: ${req.requestId})`);
      }

      // 1. Check dynamic RouteRegistry
      let registryMatch = null;
      if (typeof RouteRegistry !== 'undefined' && RouteRegistry.match) {
        registryMatch = RouteRegistry.match(req.method, req.path);
      }

      if (registryMatch) {
        req.params = registryMatch.params || {};
        const routeDef = registryMatch.route;

        // Permission check middleware
        if (routeDef.permissions && routeDef.permissions.length > 0) {
          if (typeof PermissionMiddleware !== 'undefined' && PermissionMiddleware.check) {
            PermissionMiddleware.check(req, routeDef.permissions);
          }
        }

        let controllerObj = routeDef.controller;
        let actionResult;

        if (typeof controllerObj === 'string' && typeof globalThis !== 'undefined' && globalThis[controllerObj]) {
          controllerObj = globalThis[controllerObj];
        }

        if (typeof controllerObj === 'function') {
          // Direct function handler
          actionResult = controllerObj(req);
        } else if (controllerObj && typeof controllerObj[routeDef.action] === 'function') {
          // Controller object action method
          actionResult = controllerObj[routeDef.action](req);
        } else if (typeof routeDef.action === 'function') {
          actionResult = routeDef.action(req);
        } else {
          throw typeof NotFoundError !== 'undefined'
            ? new NotFoundError(`Target action '${routeDef.action}' on controller is not callable`)
            : new Error(`Controller action not found`);
        }

        return formatOutput(actionResult, req.requestId);
      }

      // 2. Fallback to Legacy Action Registry
      const methodLegacyRoutes = legacyRoutes[req.method] || {};
      const legacyHandlers = methodLegacyRoutes[req.action];

      if (legacyHandlers && legacyHandlers.length > 0) {
        const pipeline = [].concat(globalMiddlewares, legacyHandlers);
        let index = 0;
        let legacyResult = null;

        function next(err) {
          if (err) throw typeof err === 'string' ? new Error(err) : err;
          if (index < pipeline.length) {
            const currentHandler = pipeline[index++];
            legacyResult = currentHandler(req, next);
          }
        }

        next();
        return formatOutput(legacyResult, req.requestId);
      }

      // 3. Unmatched route -> Throw NotFoundError
      if (typeof NotFoundError !== 'undefined') {
        throw new NotFoundError(`Endpoint route [${req.method}] '${req.path}' was not found in registry`);
      }
      throw new Error(`Endpoint route [${req.method}] '${req.path}' not found`);

    } catch (err) {
      const reqId = req ? req.requestId : null;
      if (typeof ErrorHandler !== 'undefined' && ErrorHandler.handle) {
        return ErrorHandler.handle(err, reqId);
      }

      // Fallback if ErrorHandler missing
      const errorMsg = err && err.message ? err.message : 'Internal Server Error';
      const errorObj = {
        success: false,
        error: {
          message: errorMsg,
          code: 'INTERNAL_SERVER_ERROR',
          status: 500,
          requestId: reqId,
          timestamp: new Date().toISOString()
        }
      };

      if (typeof Response !== 'undefined' && Response.createOutput) {
        return Response.createOutput(errorObj);
      }
      return ContentService.createTextOutput(JSON.stringify(errorObj)).setMimeType(ContentService.MimeType.JSON);
    }
  }

  /**
   * Helper to format controller return value into final ContentService TextOutput response.
   * @private
   * @param {*} result 
   * @param {string} requestId 
   * @returns {GoogleAppsScript.Content.TextOutput}
   */
  function formatOutput(result, requestId) {
    if (result && typeof result.setMimeType === 'function') {
      return result; // Already a ContentService output
    }

    let payload;
    if (result && typeof result === 'object' && result.success !== undefined) {
      payload = result;
      if (!payload.requestId) payload.requestId = requestId;
    } else if (result !== undefined && result !== null) {
      payload = {
        success: true,
        data: result,
        message: 'Success',
        requestId: requestId,
        timestamp: new Date().toISOString()
      };
    } else {
      payload = {
        success: true,
        message: 'Operation completed successfully',
        requestId: requestId,
        timestamp: new Date().toISOString()
      };
    }

    if (typeof Response !== 'undefined' && Response.createOutput) {
      return Response.createOutput(payload);
    }
    return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
  }

  return {
    use: use,
    get: get,
    post: post,
    put: put,
    del: del,
    dispatch: dispatch
  };
})();

/**
 * Global doGet entrypoint required by Google Apps Script Web App architecture.
 * @param {Object} e - HTTP GET Event.
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doGet(e) {
  return Router.dispatch(e, 'GET');
}

/**
 * Global doPost entrypoint required by Google Apps Script Web App architecture.
 * @param {Object} e - HTTP POST Event.
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doPost(e) {
  return Router.dispatch(e, 'POST');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Router;
}
