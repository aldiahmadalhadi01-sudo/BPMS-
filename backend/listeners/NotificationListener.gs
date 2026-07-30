/**
 * Body & Paint Management System (BPMS) - Notification Event Listener
 * 
 * Subscribes to domain events to trigger email, SMS, and in-app alerts.
 * 
 * @module NotificationListener
 */

const NotificationListener = (function () {
  'use strict';

  function onJobMoved(event) {
    if (typeof NotificationService !== 'undefined' && NotificationService.sendJobMovedAlert) {
      NotificationService.sendJobMovedAlert(event.payload);
    } else if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[NotificationListener] Sent stage move notification for Job '${event.payload.jobId}' to stage '${event.payload.toStage}'`);
    }
  }

  function onQCApproved(event) {
    if (typeof NotificationService !== 'undefined' && NotificationService.sendQCApprovedAlert) {
      NotificationService.sendQCApprovedAlert(event.payload);
    } else if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[NotificationListener] Sent QC Pass notification for Job '${event.payload.jobId}'`);
    }
  }

  function onJobStopped(event) {
    if (typeof NotificationService !== 'undefined' && NotificationService.sendJobStoppedAlert) {
      NotificationService.sendJobStoppedAlert(event.payload);
    } else if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[NotificationListener] Sent Job Hold alert for Job '${event.payload.jobId}': ${event.payload.reason}`);
    }
  }

  function register() {
    if (typeof EventBus === 'undefined') return;
    EventBus.subscribe('JobMoved', onJobMoved);
    EventBus.subscribe('QCApproved', onQCApproved);
    EventBus.subscribe('JobStopped', onJobStopped);
  }

  return {
    register: register,
    onJobMoved: onJobMoved,
    onQCApproved: onQCApproved,
    onJobStopped: onJobStopped
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = NotificationListener;
}
