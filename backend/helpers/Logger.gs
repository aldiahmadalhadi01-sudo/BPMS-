/**
 * Body & Paint Management System (BPMS) - Centralized Logger
 * 
 * Provides unified logging and audit tracking across Apps Script backend execution.
 * Supports Stackdriver execution logging and persistent system audit records in LOG_ACTIVITY sheet.
 * 
 * @module Logger
 */

const Logger = (function () {
  'use strict';

  const LOG_LEVELS = {
    DEBUG: 1,
    INFO: 2,
    WARNING: 3,
    ERROR: 4,
    AUDIT: 5
  };

  /**
   * Resolves configured numeric minimum log level threshold.
   * Why: Prevents verbose DEBUG noise in production environments.
   * 
   * @private
   * @returns {number} Numeric log level threshold.
   */
  function getMinLogLevel() {
    const configuredLevel = Config.getProperty('LOG_LEVEL', 'INFO');
    return LOG_LEVELS[configuredLevel] || LOG_LEVELS.INFO;
  }

  /**
   * Formats a structured log entry payload.
   * Why: Ensures log entries have consistent fields for parsing and debugging.
   * 
   * @private
   * @param {string} level - Log severity label.
   * @param {string} message - Primary log description.
   * @param {Object} [context] - Contextual state or metadata.
   * @returns {Object} Structured log entry.
   */
  function formatLogEntry(level, message, context) {
    return {
      timestamp: new Date().toISOString(),
      level: level,
      message: message,
      context: context || null
    };
  }

  /**
   * Writes log entry to Stackdriver Console.
   * Why: Leverages Google Cloud logging infrastructure for real-time monitoring.
   * 
   * @private
   * @param {string} level - Log level.
   * @param {Object} logEntry - Formatted log entry object.
   */
  function writeToConsole(level, logEntry) {
    const formattedString = `[${logEntry.timestamp}] [${logEntry.level}] ${logEntry.message}` +
      (logEntry.context ? ' ' + JSON.stringify(logEntry.context) : '');

    switch (level) {
      case 'DEBUG':
        console.log(formattedString);
        break;
      case 'INFO':
        console.info(formattedString);
        break;
      case 'WARNING':
        console.warn(formattedString);
        break;
      case 'ERROR':
        console.error(formattedString);
        break;
      case 'AUDIT':
        console.info('[AUDIT_EVENT] ' + formattedString);
        break;
      default:
        console.log(formattedString);
    }
  }

  /**
   * Appends an audit trail entry directly into the LOG_ACTIVITY database sheet.
   * Why: Provides immutable audit compliance logging for security and mutations.
   * 
   * @private
   * @param {Object} auditData - Audit details.
   */
  function persistAuditToSheet(auditData) {
    try {
      const spreadsheetId = Config.getSpreadsheetId();
      if (!spreadsheetId) return;
      
      const ss = SpreadsheetApp.openById(spreadsheetId);
      const sheet = ss.getSheetByName(Config.SHEETS.LOG_ACTIVITY);
      if (!sheet) return;

      const callId = Date.now(); // Auto-seq integer fallback
      const logId = 'LOG-' + Math.floor(Math.random() * 1000000);
      const createdAt = new Date().toISOString();

      sheet.appendRow([
        callId,
        logId,
        auditData.userId || 'SYSTEM',
        auditData.action || 'SYSTEM_EVENT',
        auditData.entity || 'SYSTEM',
        auditData.entityId || 'N/A',
        JSON.stringify(auditData.details || {}),
        auditData.ipAddress || '0.0.0.0',
        createdAt
      ]);
    } catch (e) {
      console.error('Failed to persist audit trail to LOG_ACTIVITY sheet: ' + e.message);
    }
  }

  /**
   * Logs a DEBUG message.
   * Why: Used for granular developer troubleshooting during development.
   * 
   * @param {string} message - Description.
   * @param {Object} [context] - Contextual data.
   */
  function debug(message, context) {
    if (getMinLogLevel() <= LOG_LEVELS.DEBUG) {
      const entry = formatLogEntry('DEBUG', message, context);
      writeToConsole('DEBUG', entry);
    }
  }

  /**
   * Logs an INFO message.
   * Why: Tracks normal application lifecycle milestones and API events.
   * 
   * @param {string} message - Description.
   * @param {Object} [context] - Contextual data.
   */
  function info(message, context) {
    if (getMinLogLevel() <= LOG_LEVELS.INFO) {
      const entry = formatLogEntry('INFO', message, context);
      writeToConsole('INFO', entry);
    }
  }

  /**
   * Logs a WARNING message.
   * Why: Flags non-fatal operational anomalies or recoverable issue states.
   * 
   * @param {string} message - Description.
   * @param {Object} [context] - Contextual data.
   */
  function warn(message, context) {
    if (getMinLogLevel() <= LOG_LEVELS.WARNING) {
      const entry = formatLogEntry('WARNING', message, context);
      writeToConsole('WARNING', entry);
    }
  }

  /**
   * Logs an ERROR message.
   * Why: Captures system exceptions and severe runtime failures.
   * 
   * @param {string} message - Description.
   * @param {Object} [context] - Contextual data or exception object.
   */
  function error(message, context) {
    if (getMinLogLevel() <= LOG_LEVELS.ERROR) {
      const entry = formatLogEntry('ERROR', message, context);
      writeToConsole('ERROR', entry);
    }
  }

  /**
   * Records an AUDIT event.
   * Why: Tracks critical security, authorization, and data mutation actions for compliance.
   * 
   * @param {string} action - Action code (e.g. USER_LOGIN, STAGE_ADVANCE, QC_SUBMIT).
   * @param {string} userId - User initiating action.
   * @param {string} entity - Target database entity name.
   * @param {string} entityId - Target entity business identifier.
   * @param {Object} [details] - Additional contextual snapshot data.
   */
  function audit(action, userId, entity, entityId, details) {
    const auditData = {
      action: action,
      userId: userId || 'SYSTEM',
      entity: entity,
      entityId: entityId,
      details: details || {}
    };

    const entry = formatLogEntry('AUDIT', `[${action}] User ${userId} on ${entity} (${entityId})`, auditData);
    writeToConsole('AUDIT', entry);
    persistAuditToSheet(auditData);
  }

  return {
    debug: debug,
    info: info,
    warn: warn,
    error: error,
    audit: audit
  };
})();
