/**
 * Body & Paint Management System (BPMS) - Analytics Event Listener
 * 
 * Aggregates operational performance indicators upon completion, delivery, and QC events.
 * 
 * @module AnalyticsListener
 */

const AnalyticsListener = (function () {
  'use strict';

  function onJobCompleted(event) {
    if (typeof AnalyticsService !== 'undefined' && AnalyticsService.recalculateJobMetrics) {
      AnalyticsService.recalculateJobMetrics(event.payload.jobId);
    } else if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[AnalyticsListener] Updated job completion analytics for Job '${event.payload.jobId}'`);
    }
  }

  function onQCApproved(event) {
    if (typeof AnalyticsService !== 'undefined' && AnalyticsService.recordQCPassMetric) {
      AnalyticsService.recordQCPassMetric(event.payload);
    } else if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[AnalyticsListener] Updated QC pass analytics for Job '${event.payload.jobId}'`);
    }
  }

  function onVehicleDelivered(event) {
    if (typeof AnalyticsService !== 'undefined' && AnalyticsService.recordDeliveryMetric) {
      AnalyticsService.recordDeliveryMetric(event.payload);
    } else if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[AnalyticsListener] Updated vehicle delivery lead-time analytics for Job '${event.payload.jobId}'`);
    }
  }

  function register() {
    if (typeof EventBus === 'undefined') return;
    EventBus.subscribe('JobCompleted', onJobCompleted);
    EventBus.subscribe('QCApproved', onQCApproved);
    EventBus.subscribe('VehicleDelivered', onVehicleDelivered);
  }

  return {
    register: register,
    onJobCompleted: onJobCompleted,
    onQCApproved: onQCApproved,
    onVehicleDelivered: onVehicleDelivered
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AnalyticsListener;
}
