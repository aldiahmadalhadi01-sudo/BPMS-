/**
 * Body & Paint Management System (BPMS) - Dashboard Event Listener
 * 
 * Subscribes to domain events and triggers cache invalidation and metric
 * updates in DashboardRepository / DashboardService without direct service coupling.
 * 
 * @module DashboardListener
 */

const DashboardListener = (function () {
  'use strict';

  function onJobCreated(event) {
    if (typeof DashboardRepository !== 'undefined' && DashboardRepository.clearCache) {
      DashboardRepository.clearCache();
    }
    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[DashboardListener] Refreshed dashboard cache for JobCreated '${event.payload.jobNo}'`);
    }
  }

  function onJobMoved(event) {
    if (typeof DashboardRepository !== 'undefined' && DashboardRepository.clearCache) {
      DashboardRepository.clearCache();
    }
    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[DashboardListener] Refreshed dashboard cache for JobMoved '${event.payload.jobId}' (${event.payload.fromStage} -> ${event.payload.toStage})`);
    }
  }

  function onJobCompleted(event) {
    if (typeof DashboardRepository !== 'undefined' && DashboardRepository.clearCache) {
      DashboardRepository.clearCache();
    }
    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[DashboardListener] Updated dashboard completion metrics for Job '${event.payload.jobId}'`);
    }
  }

  function onQCApproved(event) {
    if (typeof DashboardRepository !== 'undefined' && DashboardRepository.clearCache) {
      DashboardRepository.clearCache();
    }
    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[DashboardListener] Refreshed QC pass metrics for Job '${event.payload.jobId}'`);
    }
  }

  function onVehicleDelivered(event) {
    if (typeof DashboardRepository !== 'undefined' && DashboardRepository.clearCache) {
      DashboardRepository.clearCache();
    }
    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[DashboardListener] Recorded vehicle delivery in dashboard metrics for Job '${event.payload.jobId}'`);
    }
  }

  /**
   * Registers all dashboard event subscriptions with the EventBus.
   */
  function register() {
    if (typeof EventBus === 'undefined') return;
    EventBus.subscribe('JobCreated', onJobCreated);
    EventBus.subscribe('JobMoved', onJobMoved);
    EventBus.subscribe('JobCompleted', onJobCompleted);
    EventBus.subscribe('QCApproved', onQCApproved);
    EventBus.subscribe('VehicleDelivered', onVehicleDelivered);
  }

  return {
    register: register,
    onJobCreated: onJobCreated,
    onJobMoved: onJobMoved,
    onJobCompleted: onJobCompleted,
    onQCApproved: onQCApproved,
    onVehicleDelivered: onVehicleDelivered
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DashboardListener;
}
