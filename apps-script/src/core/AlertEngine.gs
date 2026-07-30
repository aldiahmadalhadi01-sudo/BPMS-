/**
 * Body & Paint Management System (BPMS) - AlertEngine
 * 
 * Centralized Operational Alerting Dispatcher routing incident alerts
 * across system logs, email notifications, and external webhooks.
 * 
 * @module AlertEngine
 */

const AlertEngine = (function () {
  'use strict';

  const alertHistory = [];
  const customChannelHandlers = {};

  const ALERT_TYPES = {
    FAILED_QUEUE: 'Failed Queue',
    SLOW_EXECUTION: 'Slow Execution',
    QUOTA_NEAR_LIMIT: 'Quota Near Limit',
    SPREADSHEET_OFFLINE: 'Spreadsheet Offline',
    TRIGGER_FAILURE: 'Trigger Failure',
    REPEATED_ERRORS: 'Repeated Errors',
    AUTHENTICATION_ATTACK: 'Authentication Attack',
    CACHE_FAILURE: 'Cache Failure'
  };

  /**
   * Dispatches an incident alert.
   */
  function dispatchAlert(alertType, severity, title, message, details) {
    const timestamp = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
    const alertRecord = {
      alertId: 'ALT-' + Date.now() + '-' + Math.floor(100 + Math.random() * 900),
      alertType: alertType || 'GENERAL_INCIDENT',
      severity: String(severity || 'MEDIUM').toUpperCase(), // LOW, MEDIUM, HIGH, CRITICAL
      title: title || 'Operational Alert',
      message: message || '',
      details: details || null,
      timestamp: timestamp
    };

    alertHistory.unshift(alertRecord);
    if (alertHistory.length > 200) alertHistory.pop();

    // Channel 1: Logger
    if (typeof Logger !== 'undefined') {
      const logFn = alertRecord.severity === 'CRITICAL' || alertRecord.severity === 'HIGH' ? Logger.error : Logger.warn;
      logFn(`[AlertEngine] [${alertRecord.severity}] [${alertRecord.alertType}] ${title}: ${message}`);
    }

    // Channel 2: Email Dispatch for HIGH/CRITICAL
    if (alertRecord.severity === 'CRITICAL' || alertRecord.severity === 'HIGH') {
      sendEmailAlert(alertRecord);
    }

    // Channel 3: External Webhook (Slack / Teams / Generic HTTP)
    sendWebhookAlert(alertRecord);

    // Channel 4: Custom registered handlers
    Object.keys(customChannelHandlers).forEach(channel => {
      try {
        customChannelHandlers[channel](alertRecord);
      } catch (e) {
        // Safe channel handler execution
      }
    });

    return alertRecord;
  }

  function sendEmailAlert(alertRecord) {
    try {
      if (typeof MailApp === 'undefined') return;
      const adminEmail = typeof Config !== 'undefined' && Config.getProperty ? Config.getProperty('ADMIN_ALERT_EMAIL', null) : null;
      if (!adminEmail) return;

      const subject = `[BPMS ALERT - ${alertRecord.severity}] ${alertRecord.title}`;
      const body = `BPMS Operational Incident Report\n\n` +
        `Type: ${alertRecord.alertType}\n` +
        `Severity: ${alertRecord.severity}\n` +
        `Timestamp: ${alertRecord.timestamp}\n\n` +
        `Message: ${alertRecord.message}\n\n` +
        `Details:\n${JSON.stringify(alertRecord.details, null, 2)}`;

      MailApp.sendEmail(adminEmail, subject, body);
    } catch (e) {
      if (typeof Logger !== 'undefined' && Logger.warn) {
        Logger.warn('[AlertEngine] Email alert dispatch failed: ' + e.message);
      }
    }
  }

  function sendWebhookAlert(alertRecord) {
    try {
      if (typeof UrlFetchApp === 'undefined') return;
      const webhookUrl = typeof Config !== 'undefined' && Config.getProperty ? Config.getProperty('ALERT_WEBHOOK_URL', null) : null;
      if (!webhookUrl) return;

      const payload = {
        text: `*BPMS ALERT [${alertRecord.severity}]*: *${alertRecord.title}*\n${alertRecord.message}`,
        alert: alertRecord
      };

      UrlFetchApp.fetch(webhookUrl, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      });
    } catch (e) {
      // Ignore webhook network exceptions
    }
  }

  function registerChannelHandler(channelName, handlerFn) {
    if (channelName && typeof handlerFn === 'function') {
      customChannelHandlers[channelName] = handlerFn;
    }
  }

  function getAlertHistory(limit) {
    const lim = limit || 50;
    return alertHistory.slice(0, lim);
  }

  return {
    ALERT_TYPES: ALERT_TYPES,
    dispatchAlert: dispatchAlert,
    registerChannelHandler: registerChannelHandler,
    getAlertHistory: getAlertHistory
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AlertEngine;
}
