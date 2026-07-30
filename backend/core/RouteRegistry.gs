/**
 * Body & Paint Management System (BPMS) - Central Route Registry
 * 
 * Metadata-driven route dictionary mapping HTTP methods and URL path patterns to Controllers & actions.
 * Stores comprehensive route metadata including versioning, authorization, permissions, validation handlers,
 * rate limits, audit flags, and documentation tags.
 * 
 * @module RouteRegistry
 */

const RouteRegistry = (function () {
  'use strict';

  /**
   * Internal route registry collection.
   * @type {Array<Object>}
   */
  const routes = [];

  /**
   * Normalizes URL path string for consistent matching (removes trailing slash, ensures leading slash, lowercase).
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
   * Normalizes HTTP method string to uppercase.
   * @private
   * @param {string} methodStr 
   * @returns {string}
   */
  function normalizeMethod(methodStr) {
    return String(methodStr || 'GET').toUpperCase();
  }

  /**
   * Registers a new route entry in the central registry.
   * Accepts either a single Route Definition object or positional parameters.
   * 
   * @param {Object|string} methodOrDef - Route Definition Object or HTTP Method string.
   * @param {string} [path] - Endpoint path pattern (e.g. '/api/v1/system/health').
   * @param {Object|string} [controller] - Controller class/object or global string name.
   * @param {string} [action] - Controller action method name.
   * @param {Object} [metadata={}] - Additional route metadata.
   */
  function register(methodOrDef, path, controller, action, metadata) {
    let routeEntry = {};

    if (methodOrDef && typeof methodOrDef === 'object' && methodOrDef.path) {
      // Registered via definition object
      const def = methodOrDef;
      routeEntry = {
        method: normalizeMethod(def.method),
        path: normalizePath(def.path),
        controller: def.controller,
        action: def.action,
        requiresAuth: def.requiresAuth !== false,
        permissions: Array.isArray(def.permissions) ? def.permissions : [],
        validator: def.validator || null,
        description: def.description || '',
        version: def.version || 'v1',
        tags: Array.isArray(def.tags) ? def.tags : [],
        rateLimit: typeof def.rateLimit === 'number' ? def.rateLimit : null,
        audit: Boolean(def.audit)
      };
    } else {
      // Registered via positional arguments
      const meta = metadata || {};
      routeEntry = {
        method: normalizeMethod(methodOrDef),
        path: normalizePath(path),
        controller: controller,
        action: action,
        requiresAuth: meta.requiresAuth !== false,
        permissions: Array.isArray(meta.permissions) ? meta.permissions : [],
        validator: meta.validator || null,
        description: meta.description || '',
        version: meta.version || 'v1',
        tags: Array.isArray(meta.tags) ? meta.tags : [],
        rateLimit: typeof meta.rateLimit === 'number' ? meta.rateLimit : null,
        audit: Boolean(meta.audit)
      };
    }

    // Upsert route entry if duplicate method + path already exists
    const existingIdx = routes.findIndex(
      r => r.method === routeEntry.method && r.path === routeEntry.path
    );

    if (existingIdx !== -1) {
      routes[existingIdx] = routeEntry;
    } else {
      routes.push(routeEntry);
    }
  }

  /**
   * Matches an incoming HTTP request method and URL path against registered routes.
   * 
   * @param {string} method - Incoming HTTP request method.
   * @param {string} path - Incoming endpoint URL path.
   * @returns {Object|null} Match result containing { route, params } or methodNotAllowed metadata.
   */
  function match(method, path) {
    // Auto-populate registry from RouteConfig if currently empty
    if (routes.length === 0 && typeof RouteConfig !== 'undefined' && RouteConfig.init) {
      RouteConfig.init();
    }

    const httpMethod = normalizeMethod(method);
    const cleanPath = normalizePath(path);

    // 1. Direct path & method exact match
    const exactMatch = routes.find(r => r.method === httpMethod && r.path === cleanPath);
    if (exactMatch) {
      return {
        route: exactMatch,
        params: {}
      };
    }

    // 2. Dynamic parameter route match (e.g. /api/v1/jobs/:id)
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

    // 3. Method Not Allowed Check: Path exists under a different HTTP method
    const matchingPaths = routes.filter(r => r.path === cleanPath);
    if (matchingPaths.length > 0) {
      const allowedMethods = matchingPaths.map(r => r.method);
      return {
        methodNotAllowed: true,
        allowedMethods: allowedMethods
      };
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
