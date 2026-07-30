/**
 * Body & Paint Management System (BPMS) - Data Context
 * 
 * Central execution context holding current thread request metadata, authenticated User session,
 * Spreadsheet connection handle, shared transaction state, and repository cache singletons.
 * 
 * @module DataContext
 */

const DataContext = (function () {
  'use strict';

  /**
   * Active thread context container.
   * @type {Object|null}
   */
  let currentContext = null;

  /**
   * Initializes or resets execution data context for an incoming Web App request.
   * 
   * @param {Object} [initialData] - { requestId, user, path, method }
   * @returns {Object} Context DTO
   */
  function init(initialData) {
    const data = initialData || {};
    currentContext = {
      requestId: data.requestId || (typeof Utils !== 'undefined' && Utils.generateRequestId ? Utils.generateRequestId() : `req_${Date.now()}`),
      user: data.user || null,
      path: data.path || '/',
      method: data.method || 'GET',
      startTime: Date.now(),
      spreadsheet: null,
      repoInstances: {},
      activeTransaction: null
    };

    if (typeof BaseRepository !== 'undefined' && BaseRepository.openSpreadsheet) {
      try {
        currentContext.spreadsheet = BaseRepository.openSpreadsheet();
      } catch (e) {
        // Handle deferred connection open
      }
    }

    return currentContext;
  }

  /**
   * Returns current active thread DataContext object.
   * Auto-initializes if null.
   * 
   * @returns {Object}
   */
  function get() {
    if (!currentContext) {
      init();
    }
    return currentContext;
  }

  /**
   * Updates authenticated user on active context.
   * 
   * @param {Object} userRecord 
   */
  function setUser(userRecord) {
    const ctx = get();
    ctx.user = userRecord;
  }

  /**
   * Sets active shared transaction on context.
   * 
   * @param {Object} txHandle 
   */
  function setTransaction(txHandle) {
    const ctx = get();
    ctx.activeTransaction = txHandle;
  }

  /**
   * Clears context state at the end of request lifecycle.
   */
  function clear() {
    currentContext = null;
  }

  return {
    init: init,
    get: get,
    setUser: setUser,
    setTransaction: setTransaction,
    clear: clear
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DataContext;
}
