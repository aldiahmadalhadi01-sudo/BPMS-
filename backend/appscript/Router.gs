/**
 * Body & Paint Management System (BPMS) - Central Request Router
 * 
 * Lightweight request dispatcher for Google Apps Script Web App execution (doGet and doPost).
 * Normalizes incoming request URLs and event payloads, assigns unique request tracking IDs,
 * delegates path resolution to RouteRegistry, invokes MiddlewarePipeline, and returns
 * standardized JSON responses with top-level ErrorHandler exception boundaries.
 * 
 * @module Router
 */

const Router = (function () {
  'use strict';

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
    const effectiveMethod = String(parameters._method || httpMethod || 'GET').toUpperCase();
    const actionParam = parameters.action || parameters.path || 'system/health';
    
    // Extract endpoint path (support both path parameter or path info)
    let path = parameters.path || actionParam;
    if (!path.startsWith('/')) {
      path = '/' + path;
    }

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
      action: actionParam,
      query: parameters,
      params: {},
      body: body,
      headers: headers,
      user: null,
      requestId: null,
      rawEvent: e
    };

    // Assign unique Request ID
    if (typeof RequestIdMiddleware !== 'undefined' && RequestIdMiddleware.generateId) {
      req.requestId = RequestIdMiddleware.generateId();
    } else if (typeof Utils !== 'undefined' && Utils.generateRequestId) {
      req.requestId = Utils.generateRequestId();
    } else {
      req.requestId = `req_${Date.now()}_${Math.floor(Math.random() * 65536).toString(16)}`;
    }

    return req;
  }

  /**
   * Main request dispatcher.
   * Resolves route via RouteRegistry, executes MiddlewarePipeline, and delegates exceptions to ErrorHandler.
   * 
   * @param {Object} e - GAS HTTP event object.
   * @param {string} httpMethod - Inferred HTTP method ('GET' or 'POST').
   * @returns {GoogleAppsScript.Content.TextOutput} Standardized Web App JSON response.
   */
  function dispatch(e, httpMethod) {
    let req = null;
    try {
      // 1. Receive request & parse into standardized DTO
      req = parseRequest(e, httpMethod);

      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[Router] Incoming [${req.method}] request for path '${req.path}' (requestId: ${req.requestId})`);
      }

      // Ensure RouteConfig is initialized in central registry
      if (typeof RouteConfig !== 'undefined' && RouteConfig.init) {
        RouteConfig.init();
      }

      // 2. Resolve Route via metadata-driven RouteRegistry
      const matchResult = typeof RouteRegistry !== 'undefined' && RouteRegistry.match
        ? RouteRegistry.match(req.method, req.path)
        : null;

      // Handle Route Resolution Exceptions
      if (!matchResult) {
        if (typeof NotFoundError !== 'undefined') {
          throw new NotFoundError(`Endpoint route [${req.method}] '${req.path}' was not found in RouteRegistry`, {
            path: req.path,
            method: req.method
          });
        }
        throw new Error(`Endpoint route [${req.method}] '${req.path}' not found`);
      }

      // Handle Method Not Allowed
      if (matchResult.methodNotAllowed) {
        const allowed = (matchResult.allowedMethods || []).join(', ');
        if (typeof ValidationError !== 'undefined') {
          throw new ValidationError(`HTTP method [${req.method}] not allowed for '${req.path}'. Allowed methods: [${allowed}]`, {
            method: req.method,
            allowedMethods: matchResult.allowedMethods
          });
        }
        throw new Error(`Method [${req.method}] Not Allowed for path '${req.path}'`);
      }

      // 3. Execute 7-stage Middleware Pipeline & Controller Action
      const actionResult = typeof MiddlewarePipeline !== 'undefined' && MiddlewarePipeline.execute
        ? MiddlewarePipeline.execute(req, matchResult)
        : matchResult.route.controller[matchResult.route.action](req);

      // 4. Return standardized JSON response output
      return formatOutput(actionResult, req.requestId);

    } catch (err) {
      const reqId = req ? req.requestId : null;
      if (typeof ErrorHandler !== 'undefined' && ErrorHandler.handle) {
        return ErrorHandler.handle(err, reqId);
      }

      // Fallback error response payload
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
   * Helper method to format controller return payloads into ContentService TextOutput responses.
   * @private
   * @param {*} result 
   * @param {string} requestId 
   * @returns {GoogleAppsScript.Content.TextOutput}
   */
  function formatOutput(result, requestId) {
    if (result && typeof result.setMimeType === 'function') {
      return result; // Already a ContentService output object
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

  /**
   * Registration shorthand helpers for dynamic route registration (backward compatibility).
   */
  function register(method, path, controller, action, metadata) {
    if (typeof RouteRegistry !== 'undefined' && RouteRegistry.register) {
      RouteRegistry.register(method, path, controller, action, metadata);
    }
  }

  function get(path, controller, action, metadata) {
    register('GET', path, controller, action, metadata);
  }

  function post(path, controller, action, metadata) {
    register('POST', path, controller, action, metadata);
  }

  function put(path, controller, action, metadata) {
    register('PUT', path, controller, action, metadata);
  }

  function del(path, controller, action, metadata) {
    register('DELETE', path, controller, action, metadata);
  }

  return {
    dispatch: dispatch,
    register: register,
    get: get,
    post: post,
    put: put,
    del: del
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
