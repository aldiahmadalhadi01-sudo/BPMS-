/**
 * Body & Paint Management System (BPMS) - Health Service
 * 
 * Conducts automated diagnostic checks on system components including Google Sheets,
 * CacheService, PropertiesService, DriveApp connectivity, and API responsiveness.
 * Provides system status reports for production readiness monitoring.
 * 
 * @module HealthService
 */

const HealthService = (function () {
  'use strict';

  /**
   * Executes a timed component health check.
   * @private
   */
  function checkComponent(name, checkFn) {
    const startTime = Date.now();
    try {
      const result = checkFn();
      const durationMs = Date.now() - startTime;
      return {
        name: name,
        status: result.status || 'UP',
        latencyMs: durationMs,
        details: result.details || 'Component operating normally'
      };
    } catch (err) {
      return {
        name: name,
        status: 'DOWN',
        latencyMs: Date.now() - startTime,
        error: err.message
      };
    }
  }

  /**
   * Diagnostic check for Google Spreadsheet connectivity and required sheets.
   * @private
   */
  function checkSpreadsheet() {
    const spreadsheetId = Config.getSpreadsheetId();
    if (!spreadsheetId) {
      return { status: 'DEGRADED', details: 'Spreadsheet ID property not configured' };
    }
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const requiredSheets = [
      Config.SHEETS.REPAIR_JOBS,
      Config.SHEETS.LOG_ACTIVITY,
      Config.SHEETS.USERS
    ];
    
    const missingSheets = [];
    requiredSheets.forEach(sName => {
      if (!ss.getSheetByName(sName)) {
        missingSheets.push(sName);
      }
    });

    if (missingSheets.length > 0) {
      return { status: 'DEGRADED', details: `Missing required sheets: ${missingSheets.join(', ')}` };
    }

    return { status: 'UP', details: `Connected to Spreadsheet ID: ${spreadsheetId.substring(0, 8)}...` };
  }

  /**
   * Diagnostic check for CacheService availability.
   * @private
   */
  function checkCache() {
    const testKey = 'BPMS_HEALTH_TEST_' + Date.now();
    CacheService.put(testKey, 'HEALTH_OK', 10);
    const val = CacheService.get(testKey);
    CacheService.remove(testKey);

    if (val === 'HEALTH_OK') {
      return { status: 'UP', details: 'CacheService put/get/remove operation successful' };
    }
    return { status: 'DEGRADED', details: 'CacheService returned invalid test payload' };
  }

  /**
   * Diagnostic check for PropertiesService storage.
   * @private
   */
  function checkProperties() {
    const props = PropertiesService.getScriptProperties();
    const spreadsheetId = props.getProperty('SPREADSHEET_ID') || Config.getSpreadsheetId();
    return { status: 'UP', details: `ScriptProperties accessible (SPREADSHEET_ID set: ${Boolean(spreadsheetId)})` };
  }

  /**
   * Diagnostic check for Google Drive folder access.
   * @private
   */
  function checkDrive() {
    const folderId = Config.getProperty('DRIVE_FOLDER_ID', null);
    if (!folderId) {
      return { status: 'UP', details: 'Drive folder ID optional; skipped explicit folder validation' };
    }
    const folder = DriveApp.getFolderById(folderId);
    return { status: 'UP', details: `Access verified to folder: ${folder.getName()}` };
  }

  /**
   * Performs full system health check across all sub-services.
   * 
   * @returns {Object} Health status object { status, latencyMs, checks, timestamp }
   */
  function checkHealth() {
    const startTime = Date.now();
    
    const checks = [
      checkComponent('Spreadsheet', checkSpreadsheet),
      checkComponent('CacheService', checkCache),
      checkComponent('PropertiesService', checkProperties),
      checkComponent('DriveApp', checkDrive)
    ];

    let overallStatus = 'HEALTHY';
    const hasDown = checks.some(c => c.status === 'DOWN');
    const hasDegraded = checks.some(c => c.status === 'DEGRADED');

    if (hasDown) {
      overallStatus = 'UNHEALTHY';
    } else if (hasDegraded) {
      overallStatus = 'DEGRADED';
    }

    const totalLatency = Date.now() - startTime;

    const report = {
      status: overallStatus,
      latencyMs: totalLatency,
      checks: checks,
      timestamp: Utils.formatIsoDate()
    };

    Logger.info(`[HealthService] Health check executed. Status: ${overallStatus} (${totalLatency}ms)`);
    return report;
  }

  /**
   * Returns comprehensive system status including active environment metadata.
   * 
   * @returns {Object} Detailed status metrics object.
   */
  function getSystemStatus() {
    const health = checkHealth();
    return {
      appName: 'Body & Paint Management System (BPMS)',
      environment: Config.getProperty('NODE_ENV', 'production'),
      version: Config.getProperty('APP_VERSION', '1.0.0'),
      health: health,
      serverTime: Utils.formatIsoDate()
    };
  }

  /**
   * Fast, lightweight ping probe for load balancer or health check pings.
   * 
   * @returns {Object} { status: 'OK', timestamp: string }
   */
  function ping() {
    return {
      status: 'OK',
      timestamp: Utils.formatIsoDate()
    };
  }

  return {
    checkHealth: checkHealth,
    getSystemStatus: getSystemStatus,
    ping: ping
  };
})();
