/**
 * Body & Paint Management System (BPMS) - AppInitializer
 * 
 * Automatically initializes and registers Domain Event Listeners on application boot.
 * 
 * @module AppInitializer
 */

const AppInitializer = (function () {
  'use strict';

  let initialized = false;

  function init() {
    if (initialized) return;

    if (typeof DashboardListener !== 'undefined' && DashboardListener.register) {
      DashboardListener.register();
    }

    if (typeof TimelineListener !== 'undefined' && TimelineListener.register) {
      TimelineListener.register();
    }

    if (typeof NotificationListener !== 'undefined' && NotificationListener.register) {
      NotificationListener.register();
    }

    if (typeof AuditListener !== 'undefined' && AuditListener.register) {
      AuditListener.register();
    }

    if (typeof AnalyticsListener !== 'undefined' && AnalyticsListener.register) {
      AnalyticsListener.register();
    }

    initialized = true;

    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info('[AppInitializer] Domain Event Listeners successfully registered');
    }
  }

  // Auto-run initialization
  try {
    init();
  } catch (e) {
    // Fail safe during module load
  }

  return {
    init: init,
    isInitialized: () => initialized
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AppInitializer;
}
