/**
 * Body & Paint Management System (BPMS) - MetricsService
 * 
 * Service interface delegating operational metrics collection, aggregation,
 * and reporting to MetricsEngine.
 * 
 * @module MetricsService
 */

const MetricsService = (function () {
  'use strict';

  function recordMetric(metricName, value, tags) {
    if (typeof MetricsEngine !== 'undefined') {
      MetricsEngine.incrementCounter(metricName, value);
    }
  }

  function incrementCounter(metricName, amount) {
    if (typeof MetricsEngine !== 'undefined') {
      MetricsEngine.incrementCounter(metricName, amount);
    }
  }

  function recordTiming(metricName, durationMs) {
    if (typeof MetricsEngine !== 'undefined') {
      MetricsEngine.recordTiming(metricName, durationMs);
    }
  }

  function getAllMetrics() {
    if (typeof MetricsEngine !== 'undefined') {
      return MetricsEngine.getAllMetrics();
    }
    return { counters: {}, timings: {}, summary: {} };
  }

  function resetMetrics() {
    if (typeof MetricsEngine !== 'undefined') {
      MetricsEngine.resetMetrics();
    }
  }

  return {
    recordMetric: recordMetric,
    incrementCounter: incrementCounter,
    recordTiming: recordTiming,
    getAllMetrics: getAllMetrics,
    resetMetrics: resetMetrics
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MetricsService;
}
