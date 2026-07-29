/**
 * Body & Paint Management System (BPMS) - Scheduler Service
 * 
 * Manages Google Apps Script time-driven triggers programmatically,
 * defining daily automated execution schedules for BPMS workshop routines.
 * 
 * @module SchedulerService
 */

/**
 * Top-level Google Apps Script entry point for daily time-driven trigger callback.
 * Required because Apps Script triggers invoke top-level global functions.
 */
function bpmsDailySchedulerTrigger() {
  return SchedulerService.dailyScheduler();
}

const SchedulerService = (function () {
  'use strict';

  const TRIGGER_FUNCTION_NAME = 'bpmsDailySchedulerTrigger';

  /**
   * Main callback function executed by Google Apps Script time-driven triggers.
   * Runs automated reminder sweep and logs results.
   * 
   * @returns {Object} Execution summary report
   */
  function dailyScheduler() {
    Logger.info('[SchedulerService] Starting Daily Automated Scheduler Routine...');
    const startTime = new Date().getTime();

    let sweepReport = null;
    let errorMsg = null;

    try {
      // Execute master automated reminder checks
      sweepReport = ReminderService.runAllReminders();

      // Log execution success in audit history
      if (typeof NotificationService !== 'undefined' && NotificationService.sendAuditNotification) {
        NotificationService.sendAuditNotification({
          actionName: 'DAILY_SCHEDULER_EXECUTION',
          performedBy: 'APPS_SCRIPT_TRIGGER',
          details: `Daily scheduler executed successfully. Total notifications sent: ${sweepReport.totalNotificationsSent || 0}`
        });
      }

    } catch (err) {
      errorMsg = err.message;
      Logger.error(`[SchedulerService] Daily scheduler routine failed: ${errorMsg}`);

      if (typeof NotificationService !== 'undefined' && NotificationService.sendAuditNotification) {
        NotificationService.sendAuditNotification({
          actionName: 'DAILY_SCHEDULER_FAILURE',
          performedBy: 'APPS_SCRIPT_TRIGGER',
          details: `Daily scheduler failed with error: ${errorMsg}`
        });
      }
    }

    const durationMs = new Date().getTime() - startTime;
    Logger.info(`[SchedulerService] Daily Scheduler completed in ${durationMs}ms`);

    return {
      success: !errorMsg,
      durationMs: durationMs,
      timestamp: Utils.formatIsoDate(),
      report: sweepReport,
      error: errorMsg
    };
  }

  /**
   * Programmatically installs a daily Apps Script time-driven trigger.
   * Clears existing triggers for this function before creating a new one to prevent duplication.
   * 
   * @param {number} [atHour=8] - Hour of the day (0-23) to execute daily sweep (default 8 AM)
   * @returns {Object} Trigger setup status
   */
  function setupDailyTriggers(atHour) {
    const hour = (typeof atHour === 'number' && atHour >= 0 && atHour <= 23) ? Math.floor(atHour) : 8;

    Logger.info(`[SchedulerService] Setting up daily trigger for '${TRIGGER_FUNCTION_NAME}' at ${hour}:00...`);

    // Remove old triggers first
    removeDailyTriggers();

    try {
      const trigger = ScriptApp.newTrigger(TRIGGER_FUNCTION_NAME)
        .timeBased()
        .atHour(hour)
        .everyDays(1)
        .create();

      Logger.info(`[SchedulerService] Created trigger ID: ${trigger.getUniqueId()}`);

      return {
        success: true,
        triggerId: trigger.getUniqueId(),
        functionName: TRIGGER_FUNCTION_NAME,
        scheduledHour: hour,
        message: `Daily time-driven trigger successfully installed for ${hour}:00 AM/PM`
      };

    } catch (err) {
      Logger.error(`[SchedulerService] Failed installing daily trigger: ${err.message}`);
      return {
        success: false,
        error: err.message
      };
    }
  }

  /**
   * Removes all active Apps Script time-driven triggers for the BPMS daily scheduler.
   * 
   * @returns {Object} { success: boolean, removedCount: number }
   */
  function removeDailyTriggers() {
    let removedCount = 0;
    try {
      const triggers = ScriptApp.getProjectTriggers();
      triggers.forEach(trig => {
        if (trig.getHandlerFunction() === TRIGGER_FUNCTION_NAME) {
          ScriptApp.deleteTrigger(trig);
          removedCount++;
        }
      });
      Logger.info(`[SchedulerService] Removed ${removedCount} existing trigger(s)`);
      return { success: true, removedCount: removedCount };
    } catch (err) {
      Logger.error(`[SchedulerService] Error removing triggers: ${err.message}`);
      return { success: false, removedCount: removedCount, error: err.message };
    }
  }

  /**
   * Retrieves status and details of all installed BPMS project triggers.
   * 
   * @returns {Array<Object>} List of installed trigger descriptors
   */
  function getTriggerStatus() {
    try {
      const triggers = ScriptApp.getProjectTriggers();
      return triggers.map(trig => {
        return {
          triggerId: trig.getUniqueId(),
          functionName: trig.getHandlerFunction(),
          triggerSource: trig.getTriggerSource() ? trig.getTriggerSource().toString() : 'UNKNOWN',
          eventType: trig.getEventType() ? trig.getEventType().toString() : 'TIME_DRIVEN'
        };
      });
    } catch (err) {
      Logger.error(`[SchedulerService] Failed querying trigger status: ${err.message}`);
      return [];
    }
  }

  return {
    dailyScheduler: dailyScheduler,
    setupDailyTriggers: setupDailyTriggers,
    removeDailyTriggers: removeDailyTriggers,
    getTriggerStatus: getTriggerStatus
  };
})();
