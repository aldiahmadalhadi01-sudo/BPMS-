/**
 * Body & Paint Management System (BPMS) - Notification Controller
 * 
 * Handles sending emails, SLA breach warnings, waiting part reminders, QC alerts,
 * delivery readiness notifications, audit logs, and trigger schedulers.
 * 
 * @module NotificationController
 */

const NotificationController = (function () {
  'use strict';

  /**
   * Helper to execute NotificationValidator and throw ValidationError on error.
   * @private
   */
  function runValidation(validatorFn, payload, errorMessage) {
    if (typeof validatorFn === 'function') {
      const errors = validatorFn(payload);
      if (errors && errors.length > 0) {
        BaseController.validationError(errors, errorMessage || 'Notification validation failed');
      }
    }
  }

  /**
   * POST /notification/send or action=notification/send
   * Sends generic notification or email alert.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function sendNotification(req) {
    return BaseController.logExecution('NotificationController.sendNotification', function () {
      const body = req.body || {};
      if (typeof NotificationValidator !== 'undefined') {
        runValidation(NotificationValidator.validateSendNotification, body, 'Notification dispatch validation failed');
      }
      const result = NotificationService.sendNotification(body);
      return BaseController.success(result, 'Notification dispatched successfully');
    });
  }

  /**
   * POST /notification/sla-warning or action=notification/sla-warning
   * Sends SLA breach warning notification for delayed repair jobs.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function sendSlaWarning(req) {
    return BaseController.logExecution('NotificationController.sendSlaWarning', function () {
      const body = req.body || {};
      if (typeof NotificationValidator !== 'undefined') {
        runValidation(NotificationValidator.validateSlaWarning, body, 'SLA warning validation failed');
      }
      const result = NotificationService.sendSlaWarning(body.jobId, body.stageCode, body.hoursOverdue, body.recipients);
      return BaseController.success(result, 'SLA warning alert sent successfully');
    });
  }

  /**
   * POST /notification/waiting-part or action=notification/waiting-part
   * Sends part arrival / waiting part reminder notification.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function sendWaitingPartReminder(req) {
    return BaseController.logExecution('NotificationController.sendWaitingPartReminder', function () {
      const body = req.body || {};
      if (typeof NotificationValidator !== 'undefined') {
        runValidation(NotificationValidator.validateWaitingPart, body, 'Waiting part validation failed');
      }
      const result = NotificationService.sendWaitingPartReminder(body.jobId, body.partDetails, body.recipients);
      return BaseController.success(result, 'Waiting part reminder notification sent');
    });
  }

  /**
   * POST /notification/qc-ready or action=notification/qc-ready
   * Sends notification to QC inspector when job enters QC stage.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function sendQcReady(req) {
    return BaseController.logExecution('NotificationController.sendQcReady', function () {
      const body = req.body || {};
      if (typeof NotificationValidator !== 'undefined') {
        runValidation(NotificationValidator.validateQcReady, body, 'QC ready validation failed');
      }
      const result = NotificationService.sendQcReadyNotification(body.jobId, body.inspectorId);
      return BaseController.success(result, 'QC inspection ready alert sent');
    });
  }

  /**
   * POST /notification/delivery-ready or action=notification/delivery-ready
   * Sends notification to Service Advisor and Customer when vehicle is ready for delivery.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function sendDeliveryReady(req) {
    return BaseController.logExecution('NotificationController.sendDeliveryReady', function () {
      const body = req.body || {};
      if (typeof NotificationValidator !== 'undefined') {
        runValidation(NotificationValidator.validateDeliveryReady, body, 'Delivery ready validation failed');
      }
      const result = NotificationService.sendDeliveryReadyNotification(body.jobId, body.customerEmail);
      return BaseController.success(result, 'Delivery ready notification sent successfully');
    });
  }

  /**
   * POST /notification/audit or action=notification/audit
   * Logs and dispatches critical security or system audit notification.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function sendAuditNotification(req) {
    return BaseController.logExecution('NotificationController.sendAuditNotification', function () {
      const body = req.body || {};
      if (typeof NotificationValidator !== 'undefined') {
        runValidation(NotificationValidator.validateAuditNotification, body, 'Audit notification validation failed');
      }
      const result = NotificationService.sendAuditNotification(body.actionName, body.user, body.details);
      return BaseController.success(result, 'Audit notification logged');
    });
  }

  /**
   * GET /notification/list or action=notification/list
   * Returns recent notification history logs.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getNotifications(req) {
    return BaseController.logExecution('NotificationController.getNotifications', function () {
      const q = req.query || {};
      const limit = Number(q.limit) || 50;
      const data = NotificationService.getNotifications(q.userId || q.recipient, limit);
      return BaseController.success(data, 'Notification history list retrieved');
    });
  }

  /**
   * POST /notification/run-reminders or action=notification/run-reminders
   * Executes automated daily background reminder job routines.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function runReminders(req) {
    return BaseController.logExecution('NotificationController.runReminders', function () {
      let summary = {};
      if (typeof ReminderService !== 'undefined' && ReminderService.runAllReminders) {
        summary = ReminderService.runAllReminders();
      } else {
        summary = { executed: true, timestamp: Utils.formatIsoDate() };
      }
      return BaseController.success(summary, 'Automated reminder routines executed');
    });
  }

  /**
   * POST /notification/scheduler/setup or action=notification/scheduler/setup
   * Installs Apps Script time-driven triggers for daily automated jobs.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function setupScheduler(req) {
    return BaseController.logExecution('NotificationController.setupScheduler', function () {
      const body = req.body || {};
      if (typeof NotificationValidator !== 'undefined') {
        runValidation(NotificationValidator.validateSchedulerSetup, body, 'Scheduler setup validation failed');
      }
      const atHour = body.atHour !== undefined ? Number(body.atHour) : 7;
      let result = {};
      if (typeof SchedulerService !== 'undefined' && SchedulerService.setupDailyTriggers) {
        result = SchedulerService.setupDailyTriggers(atHour);
      }
      return BaseController.success(result, `Daily notification trigger scheduled at ${atHour}:00 AM`);
    });
  }

  /**
   * POST /notification/scheduler/remove or action=notification/scheduler/remove
   * Removes installed Apps Script time-driven notification triggers.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function removeScheduler(req) {
    return BaseController.logExecution('NotificationController.removeScheduler', function () {
      let result = {};
      if (typeof SchedulerService !== 'undefined' && SchedulerService.removeDailyTriggers) {
        result = SchedulerService.removeDailyTriggers();
      }
      return BaseController.success(result, 'Daily notification triggers removed');
    });
  }

  /**
   * GET /notification/scheduler/status or action=notification/scheduler/status
   * Checks status of active Apps Script notification triggers.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getSchedulerStatus(req) {
    return BaseController.logExecution('NotificationController.getSchedulerStatus', function () {
      let status = {};
      if (typeof SchedulerService !== 'undefined' && SchedulerService.getTriggerStatus) {
        status = SchedulerService.getTriggerStatus();
      }
      return BaseController.success(status, 'Scheduler status retrieved');
    });
  }

  return {
    sendNotification: sendNotification,
    sendSlaWarning: sendSlaWarning,
    sendWaitingPartReminder: sendWaitingPartReminder,
    sendQcReady: sendQcReady,
    sendDeliveryReady: sendDeliveryReady,
    sendAuditNotification: sendAuditNotification,
    getNotifications: getNotifications,
    runReminders: runReminders,
    setupScheduler: setupScheduler,
    removeScheduler: removeScheduler,
    getSchedulerStatus: getSchedulerStatus
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = NotificationController;
}
