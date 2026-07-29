/**
 * Body & Paint Management System (BPMS) - Notification Router
 * 
 * Registers API endpoints for notifications, email alerts, SLA warnings, waiting part reminders,
 * QC/Delivery events, audit logs, automated reminder sweeps, and Apps Script time-driven scheduler management.
 * Delegates execution to NotificationController.
 * 
 * @module NotificationRouter
 */

const NotificationRouter = (function () {
  'use strict';

  function init() {
    // 1. Send Custom Notification: POST notification/send or action=notification/send
    Router.post('notification/send', NotificationController.sendNotification);

    // 2. Trigger SLA Warning: POST notification/sla-warning or action=notification/sla-warning
    Router.post('notification/sla-warning', NotificationController.sendSlaWarning);

    // 3. Trigger Waiting Part Reminder: POST notification/waiting-part or action=notification/waiting-part
    Router.post('notification/waiting-part', NotificationController.sendWaitingPartReminder);

    // 4. Trigger QC Ready Notification: POST notification/qc-ready or action=notification/qc-ready
    Router.post('notification/qc-ready', NotificationController.sendQcReady);

    // 5. Trigger Delivery Ready Notification: POST notification/delivery-ready or action=notification/delivery-ready
    Router.post('notification/delivery-ready', NotificationController.sendDeliveryReady);

    // 6. Trigger Audit Alert Notification: POST notification/audit or action=notification/audit
    Router.post('notification/audit', NotificationController.sendAuditNotification);

    // 7. Get Notification History: GET notification/list or action=notification/list
    Router.get('notification/list', NotificationController.getNotifications);

    // 8. Run Master Automated Reminder Sweep: POST notification/run-reminders or action=notification/run-reminders
    Router.post('notification/run-reminders', NotificationController.runReminders);

    // 9. Setup Daily Apps Script Trigger: POST notification/scheduler/setup or action=notification/scheduler/setup
    Router.post('notification/scheduler/setup', NotificationController.setupScheduler);

    // 10. Remove Daily Apps Script Trigger: POST notification/scheduler/remove or action=notification/scheduler/remove
    Router.post('notification/scheduler/remove', NotificationController.removeScheduler);

    // 11. Get Trigger Status: GET notification/scheduler/status or action=notification/scheduler/status
    Router.get('notification/scheduler/status', NotificationController.getSchedulerStatus);

    Logger.info('[NotificationRouter] Successfully registered Notification routes to NotificationController');
  }

  // Auto-initialize routes on script load
  init();

  return {
    init: init
  };
})();
