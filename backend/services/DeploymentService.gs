/**
 * Body & Paint Management System (BPMS) - Deployment Service
 * 
 * Conducts automated production deployment readiness checks, verifies environment configuration,
 * schema completeness, script triggers, and release versioning metadata.
 * 
 * @module DeploymentService
 */

const DeploymentService = (function () {
  'use strict';

  const APP_VERSION = '1.0.0-RELEASE';

  /**
   * Evaluates a individual deployment requirement condition.
   * @private
   */
  function evaluateCheck(id, title, category, checkFn) {
    try {
      const res = checkFn();
      return {
        id: id,
        title: title,
        category: category,
        passed: res.passed,
        details: res.details || (res.passed ? 'Check passed' : 'Check failed'),
        required: res.required !== false
      };
    } catch (e) {
      return {
        id: id,
        title: title,
        category: category,
        passed: false,
        details: 'Exception during evaluation: ' + e.message,
        required: true
      };
    }
  }

  /**
   * Executes the full Production Deployment Checklist.
   * 
   * @returns {Object} { isReady: boolean, scorePct: number, checks: Array<Object>, timestamp: string }
   */
  function runProductionChecklist() {
    const checks = [
      // 1. Environment & Properties
      evaluateCheck('ENV_SS_ID', 'Spreadsheet ID Configured', 'ENVIRONMENT', function () {
        const ssId = Config.getSpreadsheetId();
        return { passed: Boolean(ssId) && ssId.length > 10, details: ssId ? `ID: ${ssId.substring(0, 8)}...` : 'Missing' };
      }),
      evaluateCheck('ENV_NODE_ENV', 'Node Environment set to Production', 'ENVIRONMENT', function () {
        const env = Config.getProperty('NODE_ENV', 'production');
        return { passed: env === 'production', details: `Environment: ${env}` };
      }),

      // 2. Database Schema Completeness
      evaluateCheck('DB_SHEETS_EXIST', 'Required Sheet Tabs Present', 'DATABASE', function () {
        const ssId = Config.getSpreadsheetId();
        if (!ssId) return { passed: false, details: 'Spreadsheet ID missing' };
        const ss = SpreadsheetApp.openById(ssId);
        const required = [
          Config.SHEETS.REPAIR_JOBS,
          Config.SHEETS.LOG_ACTIVITY,
          Config.SHEETS.USERS,
          Config.SHEETS.STAGE_LOGS,
          Config.SHEETS.SUBLET_JOBS,
          Config.SHEETS.QC_INSPECTIONS
        ];
        const missing = required.filter(s => !ss.getSheetByName(s));
        return { passed: missing.length === 0, details: missing.length === 0 ? 'All 6 core sheet tabs verified' : `Missing: ${missing.join(', ')}` };
      }),

      // 3. System Triggers
      evaluateCheck('TRIGGERS_ACTIVE', 'Scheduled System Triggers Configured', 'AUTOMATION', function () {
        const triggers = ScriptApp.getProjectTriggers();
        return { passed: triggers.length > 0, details: `${triggers.length} project trigger(s) registered` };
      }),

      // 4. Cache & Lock Services
      evaluateCheck('CACHE_READY', 'CacheService & LockService Operability', 'PERFORMANCE', function () {
        const testKey = 'DEPLOY_TEST_' + Date.now();
        CacheService.put(testKey, '1', 5);
        const ok = CacheService.get(testKey) === '1';
        CacheService.remove(testKey);
        return { passed: ok, details: ok ? 'Cache layer operating normally' : 'Cache validation failed' };
      }),

      // 5. Security & Auth
      evaluateCheck('SECURITY_KEYS', 'Security API Secret Key Set', 'SECURITY', function () {
        const key = Config.getProperty('API_SECRET_KEY', null);
        return { passed: Boolean(key) && key.length >= 16, details: key ? 'Secret key configured' : 'Using default/missing key' };
      })
    ];

    const totalCount = checks.length;
    const passedCount = checks.filter(c => c.passed).length;
    const requiredPassed = checks.filter(c => c.required && c.passed).length;
    const requiredTotal = checks.filter(c => c.required).length;

    const isReady = requiredPassed === requiredTotal;
    const scorePct = Math.round((passedCount / totalCount) * 100);

    const report = {
      isReady: isReady,
      scorePct: scorePct,
      passedCount: passedCount,
      totalCount: totalCount,
      checks: checks,
      evaluatedAt: Utils.formatIsoDate()
    };

    Logger.info(`[DeploymentService] Production checklist run completed. Ready: ${isReady} (${scorePct}%)`);
    return report;
  }

  /**
   * Verifies live post-deployment state.
   * 
   * @returns {Object} Deployment verification result.
   */
  function verifyDeployment() {
    const health = HealthService.checkHealth();
    const checklist = runProductionChecklist();

    const isHealthy = health.status === 'HEALTHY' && checklist.isReady;

    return {
      verified: isHealthy,
      version: APP_VERSION,
      healthStatus: health.status,
      checklistScore: checklist.scorePct,
      timestamp: Utils.formatIsoDate()
    };
  }

  /**
   * Returns current system release build information.
   * 
   * @returns {Object} Release info object.
   */
  function getReleaseInfo() {
    return {
      appName: 'Body & Paint Management System (BPMS)',
      version: APP_VERSION,
      buildEnvironment: Config.getProperty('NODE_ENV', 'production'),
      releaseDate: '2026-07-29',
      developer: 'BPMS Core Engineering Team',
      status: 'PRODUCTION_READY'
    };
  }

  return {
    runProductionChecklist: runProductionChecklist,
    verifyDeployment: verifyDeployment,
    getReleaseInfo: getReleaseInfo
  };
})();
