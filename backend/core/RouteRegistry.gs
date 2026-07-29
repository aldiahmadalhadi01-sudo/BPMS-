/**
 * Body & Paint Management System (BPMS) - Route Registry
 * 
 * Centralized registry mapping HTTP methods and API endpoint path patterns to Controller actions.
 * Encapsulates route metadata, authorization requirements, and RBAC permission definitions.
 * 
 * @module RouteRegistry
 */

const RouteRegistry = (function () {
  'use strict';

  /**
   * Internal route registry storage array.
   * @type {Array<Object>}
   */
  const routes = [];

  /**
   * Normalizes path string for consistent matching (removes trailing slashes, converts to lowercase).
   * @private
   * @param {string} pathStr 
   * @returns {string}
   */
  function normalizePath(pathStr) {
    if (!pathStr) return '/';
    let clean = String(pathStr).trim();
    if (!clean.startsWith('/')) clean = '/' + clean;
    if (clean.length > 1 && clean.endsWith('/')) clean = clean.substring(0, clean.length - 1);
    return clean;
  }

  /**
   * Registers a new API route definition in the central registry.
   * 
   * @param {string} method - HTTP Method ('GET', 'POST', 'PUT', 'DELETE').
   * @param {string} path - Endpoint path pattern (e.g., '/api/v1/system/health').
   * @param {Object|string} controller - Controller object or string identifier.
   * @param {string} action - Controller method name to invoke.
   * @param {Object} [metadata={}] - Route configuration options (requiresAuth, permissions, description).
   */
  function register(method, path, controller, action, metadata) {
    const httpMethod = String(method || 'GET').toUpperCase();
    const cleanPath = normalizePath(path);
    const meta = metadata || {};

    const routeEntry = {
      method: httpMethod,
      path: cleanPath,
      controller: controller,
      action: action,
      requiresAuth: meta.requiresAuth !== false, // default true
      permissions: meta.permissions || [],
      description: meta.description || ''
    };

    // Replace if exact route already registered
    const existingIdx = routes.findIndex(r => r.method === httpMethod && r.path === cleanPath);
    if (existingIdx !== -1) {
      routes[existingIdx] = routeEntry;
    } else {
      routes.push(routeEntry);
    }

    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[RouteRegistry] Registered route [${httpMethod}] ${cleanPath} -> ${typeof controller === 'string' ? controller : 'Controller'}.${action}`);
    }
  }

  /**
   * Matches an incoming HTTP request method and path against registered route entries.
   * 
   * @param {string} method - Request HTTP method.
   * @param {string} path - Request endpoint path.
   * @returns {Object|null} Matching route object or null if not registered.
   */
  function match(method, path) {
    const httpMethod = String(method || 'GET').toUpperCase();
    const cleanPath = normalizePath(path);

    // 1. Direct path lookup
    const directMatch = routes.find(r => r.method === httpMethod && r.path === cleanPath);
    if (directMatch) {
      return {
        route: directMatch,
        params: {}
      };
    }

    // 2. Query/Parameter path matching (e.g. /api/v1/jobs/:id)
    for (let i = 0; i < routes.length; i++) {
      const r = routes[i];
      if (r.method !== httpMethod) continue;

      const routeSegments = r.path.split('/');
      const reqSegments = cleanPath.split('/');

      if (routeSegments.length !== reqSegments.length) continue;

      let isMatch = true;
      const params = {};

      for (let j = 0; j < routeSegments.length; j++) {
        if (routeSegments[j].startsWith(':')) {
          const paramName = routeSegments[j].substring(1);
          params[paramName] = decodeURIComponent(reqSegments[j]);
        } else if (routeSegments[j] !== reqSegments[j]) {
          isMatch = false;
          break;
        }
      }

      if (isMatch) {
        return {
          route: r,
          params: params
        };
      }
    }

    return null;
  }

  /**
   * Resets and clears all registered routes.
   */
  function clear() {
    routes.length = 0;
  }

  /**
   * Returns a copy of all registered route objects.
   * @returns {Array<Object>}
   */
  function getRoutes() {
    return routes.slice();
  }

  return {
    register: register,
    match: match,
    clear: clear,
    getRoutes: getRoutes
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = RouteRegistry;
}
