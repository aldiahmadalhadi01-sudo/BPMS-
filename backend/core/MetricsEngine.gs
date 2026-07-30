/**
 * Body & Paint Management System (BPMS) - MetricsEngine
 * 
 * Centralized Operational Metrics collector tracking request counters, execution times,
 * cache efficiency, repository query latencies, and error rates.
 * 
 * @module MetricsEngine
 */

const MetricsEngine = (function () {
  'use strict';

  const counters = {};
  const timings = {};
  const gauges = {};

  /**
   * Increments a named counter.
   */
  function incrementCounter(metricName, amount) {
    if (!metricName) return;
    const add = amount !== undefined ? Number(amount) : 1;
    counters[metricName] = (counters[metricName] || 0) + add;
  }

  /**
   * Records a timing duration in milliseconds.
   */
  function recordTiming(metricName, durationMs) {
    if (!metricName) return;
    const dur = Number(durationMs || 0);
    if (!timings[metricName]) {
      timings[metricName] = { count: 0, totalMs: 0, minMs: dur, maxMs: dur, avgMs: 0 };
    }
    const t = timings[metricName];
    t.count++;
    t.totalMs += dur;
    t.minMs = Math.min(t.minMs, dur);
    t.maxMs = Math.max(t.maxMs, dur);
    t.avgMs = Math.round(t.totalMs / t.count);

    if (dur > 2000) {
      incrementCounter('requests.slow', 1);
    }
  }

  /**
   * Sets an instantaneous gauge value.
   */
  function setGauge(metricName, value) {
    if (!metricName) return;
    gauges[metricName] = Number(value || 0);
  }

  /**
   * Retrieves operational statistics summary.
   */
  function getAllMetrics() {
    return {
      timestamp: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString(),
      counters: Object.assign({}, counters),
      timings: Object.assign({}, timings),
      gauges: Object.assign({}, gauges),
      summary: {
        totalRequests: counters['api.requests.total'] || 0,
        slowRequests: counters['requests.slow'] || 0,
        errorCount: counters['api.errors.total'] || 0,
        cacheHits: counters['cache.hit'] || 0,
        cacheMisses: counters['cache.miss'] || 0,
        cacheHitRatioPercentage: calculateCacheHitRatio()
      }
    };
  }

  function calculateCacheHitRatio() {
    const hits = counters['cache.hit'] || 0;
    const misses = counters['cache.miss'] || 0;
    const total = hits + misses;
    if (total === 0) return 100;
    return Number(((hits / total) * 100).toFixed(2));
  }

  /**
   * Resets collected metrics counters.
   */
  function resetMetrics() {
    Object.keys(counters).forEach(k => delete counters[k]);
    Object.keys(timings).forEach(k => delete timings[k]);
    Object.keys(gauges).forEach(k => delete gauges[k]);
  }

  return {
    incrementCounter: incrementCounter,
    recordTiming: recordTiming,
    setGauge: setGauge,
    getAllMetrics: getAllMetrics,
    resetMetrics: resetMetrics
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MetricsEngine;
}
