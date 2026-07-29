/**
 * Body & Paint Management System (BPMS) - Monitoring Service
 * 
 * Collects runtime performance metrics, monitors Google Apps Script resource quotas,
 * tracks API request counts and latency, logs health snapshots, and triggers
 * automated alerts when operational thresholds are breached.
 * 
 * @module MonitoringService
 */

const MonitoringService = (function () {
  'use strict';

  const METRIC_PREFIX = 'BPMS_METRIC_';
  const CACHE_TTL_SECONDS = 3600; // 1 hour window

  /**
   * Tracks a custom operational metric counter or timing value.
   * 
   * @param {string} metricName - Identifier (e.g. 'api_requests', 'db_latency', 'errors').
   * @param {number} [value=1] - Numeric value or duration.
   * @param {Object} [tags={}] - Additional metadata tags.
   */
  function trackMetric(metricName, value, tags) {
    try {
      const val = typeof value === 'number' ? value : 1;
      const key = METRIC_PREFIX + metricName;
      
      const existing = CacheService.get(key);
      let metricData = existing ? JSON.parse(existing) : { count: 0, sum: 0, min: val, max: val, lastUpdated: null };

      metricData.count += 1;
      metricData.sum += val;
      metricData.min = Math.min(metricData.min, val);
      metricData.max = Math.max(metricData.max, val);
      metricData.lastUpdated = Utils.formatIsoDate();

      CacheService.put(key, JSON.stringify(metricData), CACHE_TTL_SECONDS);

      if (tags && tags.alertThreshold && val > tags.alertThreshold) {
        triggerAlertIfThresholdExceeded(metricName, val, tags.alertThreshold);
      }
    } catch (err) {
      Logger.warn(`[MonitoringService] Failed to track metric '${metricName}': ${err.message}`);
    }
  }

  /**
   * Retrieves summary of tracked operational metrics.
   * 
   * @returns {Object} Aggregated metrics dictionary with average calculations.
   */
  function getMetricsSummary() {
    const metricsToFetch = ['api_requests', 'db_read_ms', 'db_write_ms', 'api_errors', 'cache_hits', 'cache_misses'];
    const summary = {};

    metricsToFetch.forEach(mName => {
      const key = METRIC_PREFIX + mName;
      const cached = CacheService.get(key);
      if (cached) {
        const parsed = JSON.parse(cached);
        parsed.avg = parsed.count > 0 ? (parsed.sum / parsed.count).toFixed(2) : 0;
        summary[mName] = parsed;
      } else {
        summary[mName] = { count: 0, sum: 0, avg: 0, min: 0, max: 0, lastUpdated: null };
      }
    });

    return summary;
  }

  /**
   * Checks current Google Apps Script resource quotas (Daily Email Quota, etc).
   * 
   * @returns {Object} Resource quota snapshot.
   */
  function checkQuotas() {
    let emailQuotaRemaining = -1;
    try {
      emailQuotaRemaining = MailApp.getRemainingDailyQuota();
    } catch (e) {
      Logger.warn('[MonitoringService] Unable to fetch MailApp quota: ' + e.message);
    }

    return {
      remainingDailyEmailQuota: emailQuotaRemaining,
      quotaTimestamp: Utils.formatIsoDate(),
      status: emailQuotaRemaining > 20 ? 'HEALTHY' : (emailQuotaRemaining > 0 ? 'WARNING' : 'EXHAUSTED')
    };
  }

  /**
   * Logs a health snapshot into system logs and audit trail.
   * 
   * @returns {Object} Snapshot record.
   */
  function logHealthSnapshot() {
    const health = HealthService.checkHealth();
    const quotas = checkQuotas();
    const metrics = getMetricsSummary();

    const snapshot = {
      healthStatus: health.status,
      overallLatencyMs: health.latencyMs,
      emailQuota: quotas.remainingDailyEmailQuota,
      metrics: metrics,
      timestamp: Utils.formatIsoDate()
    };

    Logger.audit('SYSTEM_HEALTH_SNAPSHOT', 'SYSTEM', 'MONITORING', 'SNAPSHOT', snapshot);
    return snapshot;
  }

  /**
   * Dispatches security or system alert notification if a metric exceeds safe threshold.
   * 
   * @param {string} metricName - Name of the metric.
   * @param {number} value - Actual value observed.
   * @param {number} threshold - Alert trigger threshold limit.
   */
  function triggerAlertIfThresholdExceeded(metricName, value, threshold) {
    const alertMsg = `[SYSTEM ALERT] Metric '${metricName}' breached threshold! Current value: ${value}, Limit: ${threshold}`;
    Logger.error(alertMsg);

    try {
      const adminEmail = Config.getProperty('ADMIN_EMAIL', null);
      if (adminEmail && MailApp.getRemainingDailyQuota() > 0) {
        MailApp.sendEmail({
          to: adminEmail,
          subject: `[BPMS ALERT] ${metricName} Threshold Exceeded`,
          body: `${alertMsg}\nTimestamp: ${Utils.formatIsoDate()}\nPlease check BPMS Monitoring Dashboard.`
        });
      }
    } catch (e) {
      Logger.warn('[MonitoringService] Failed to send email alert notification: ' + e.message);
    }
  }

  return {
    trackMetric: trackMetric,
    getMetricsSummary: getMetricsSummary,
    checkQuotas: checkQuotas,
    logHealthSnapshot: logHealthSnapshot,
    triggerAlertIfThresholdExceeded: triggerAlertIfThresholdExceeded
  };
})();
