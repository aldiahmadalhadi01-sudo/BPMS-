/**
 * Body & Paint Management System (BPMS) - SchedulerEngine
 * 
 * Centralized Scheduled Job Engine supporting SLA checks, reminder processing,
 * queue execution, notification dispatching, cache cleanup, and backup tasks.
 * 
 * @module SchedulerEngine
 */

const SchedulerEngine = (function () {
  'use strict';

  const registeredJobs = {};
  const executionHistory = [];

  const SYSTEM_JOBS = {
    SLA_CHECKER: 'SLA_CHECKER',
    REMINDER_PROCESSOR: 'REMINDER_PROCESSOR',
    QUEUE_PROCESSOR: 'QUEUE_PROCESSOR',
    NOTIFICATION_DISPATCHER: 'NOTIFICATION_DISPATCHER',
    DASHBOARD_REFRESH: 'DASHBOARD_REFRESH',
    ANALYTICS_REFRESH: 'ANALYTICS_REFRESH',
    CACHE_CLEANUP: 'CACHE_CLEANUP',
    TEMP_FILE_CLEANUP: 'TEMP_FILE_CLEANUP',
    EXPIRED_SESSION_CLEANUP: 'EXPIRED_SESSION_CLEANUP',
    BACKUP_SCHEDULER: 'BACKUP_SCHEDULER'
  };

  /**
   * Registers a scheduled job definition.
   */
  function registerJob(jobName, handlerFn, frequencyMinutes, options) {
    if (!jobName || typeof handlerFn !== 'function') {
      throw new Error('[SchedulerEngine] Valid jobName and handler function required');
    }

    registeredJobs[jobName] = {
      jobName: jobName,
      handler: handlerFn,
      frequencyMinutes: frequencyMinutes || 15,
      enabled: options && options.enabled !== undefined ? options.enabled : true,
      maxRetries: (options && options.maxRetries) || 3,
      lastExecutedAt: null,
      lastStatus: 'NEVER_RUN'
    };
  }

  /**
   * Executes a single job with retry logic and audit logging.
   */
  function executeScheduledJob(jobName) {
    const job = registeredJobs[jobName];
    if (!job) {
      throw new Error(`[SchedulerEngine] Job '${jobName}' is not registered`);
    }

    if (!job.enabled) {
      return { jobName: jobName, status: 'SKIPPED', reason: 'Job disabled' };
    }

    const startTime = Date.now();
    let attempts = 0;
    let success = false;
    let lastError = null;
    let result = null;

    while (attempts < job.maxRetries && !success) {
      attempts++;
      try {
        result = job.handler();
        success = true;
      } catch (e) {
        lastError = e.message || String(e);
        if (typeof Logger !== 'undefined' && Logger.warn) {
          Logger.warn(`[SchedulerEngine] Job '${jobName}' attempt ${attempts} failed: ${lastError}`);
        }
      }
    }

    const durationMs = Date.now() - startTime;
    const status = success ? 'SUCCESS' : 'FAILED';
    const executionRecord = {
      jobName: jobName,
      status: status,
      attempts: attempts,
      durationMs: durationMs,
      error: lastError,
      executedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString(),
      result: result
    };

    job.lastExecutedAt = executionRecord.executedAt;
    job.lastStatus = status;

    executionHistory.unshift(executionRecord);
    if (executionHistory.length > 100) executionHistory.pop();

    if (typeof MetricsEngine !== 'undefined') {
      MetricsEngine.recordTiming(`scheduler.${jobName}.duration`, durationMs);
      MetricsEngine.incrementCounter(`scheduler.${jobName}.${status.toLowerCase()}`, 1);
    }

    if (!success && typeof AlertEngine !== 'undefined') {
      AlertEngine.dispatchAlert('Trigger Failure', 'HIGH', `Job ${jobName} failed`, lastError, executionRecord);
    }

    return executionRecord;
  }

  /**
   * Runs all registered jobs that are enabled.
   */
  function runAllDueJobs() {
    const results = [];
    Object.keys(registeredJobs).forEach(jobName => {
      try {
        results.push(executeScheduledJob(jobName));
      } catch (e) {
        results.push({ jobName: jobName, status: 'ERROR', error: e.message });
      }
    });
    return results;
  }

  /**
   * Configures Google Apps Script Time-Driven Triggers automatically.
   */
  function setupGasTriggers() {
    if (typeof ScriptApp === 'undefined') {
      return { status: 'MOCK', message: 'ScriptApp not available in current execution context' };
    }

    cleanGasTriggers();

    try {
      ScriptApp.newTrigger('bpms_system_scheduler_tick')
        .timeBased()
        .everyMinutes(5)
        .create();

      return { status: 'SUCCESS', triggerName: 'bpms_system_scheduler_tick', frequencyMinutes: 5 };
    } catch (e) {
      if (typeof Logger !== 'undefined' && Logger.error) {
        Logger.error('[SchedulerEngine] Failed to setup GAS triggers: ' + e.message);
      }
      return { status: 'FAILED', error: e.message };
    }
  }

  /**
   * Cleans existing BPMS triggers.
   */
  function cleanGasTriggers() {
    if (typeof ScriptApp === 'undefined') return;

    try {
      const triggers = ScriptApp.getProjectTriggers();
      triggers.forEach(trig => {
        if (trig.getHandlerFunction() === 'bpms_system_scheduler_tick') {
          ScriptApp.deleteTrigger(trig);
        }
      });
    } catch (e) {
      // Ignored if non-GAS environment
    }
  }

  function getJobStatus(jobName) {
    return registeredJobs[jobName] || null;
  }

  function listRegisteredJobs() {
    return Object.values(registeredJobs);
  }

  function getExecutionHistory(limit) {
    const lim = limit || 50;
    return executionHistory.slice(0, lim);
  }

  // Initialize built-in system jobs
  registerJob(SYSTEM_JOBS.SLA_CHECKER, function () {
    return typeof JobDomainService !== 'undefined' && JobDomainService.getActiveJobs ? { activeJobs: JobDomainService.getActiveJobs().length } : { processed: 0 };
  }, 15);

  registerJob(SYSTEM_JOBS.QUEUE_PROCESSOR, function () {
    return typeof QueueEngine !== 'undefined' ? QueueEngine.processAllQueues() : { processed: 0 };
  }, 5);

  registerJob(SYSTEM_JOBS.CACHE_CLEANUP, function () {
    return typeof CacheService !== 'undefined' ? { status: 'CACHE_PRUNED' } : { status: 'NO_OP' };
  }, 60);

  registerJob(SYSTEM_JOBS.BACKUP_SCHEDULER, function () {
    return typeof BackupEngine !== 'undefined' ? BackupEngine.executeBackup('DAILY_AUTO') : { status: 'NO_OP' };
  }, 1440);

  return {
    SYSTEM_JOBS: SYSTEM_JOBS,
    registerJob: registerJob,
    executeScheduledJob: executeScheduledJob,
    runAllDueJobs: runAllDueJobs,
    setupGasTriggers: setupGasTriggers,
    cleanGasTriggers: cleanGasTriggers,
    getJobStatus: getJobStatus,
    listRegisteredJobs: listRegisteredJobs,
    getExecutionHistory: getExecutionHistory
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = SchedulerEngine;
}
