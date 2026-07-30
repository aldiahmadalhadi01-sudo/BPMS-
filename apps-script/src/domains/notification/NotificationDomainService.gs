/**
 * Body & Paint Management System (BPMS) - NotificationDomainService
 * 
 * Domain Service managing alert creation and dispatch across notification channels.
 * 
 * @module NotificationDomainService
 */

const NotificationDomainService = (function () {
  'use strict';

  function dispatchNotification(recipient, title, message, channel) {
    const channelType = String(channel || 'EMAIL').toUpperCase();

    if (typeof NotificationService !== 'undefined' && NotificationService.sendAlert) {
      return NotificationService.sendAlert(recipient, title, message, channelType);
    }

    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[NotificationDomainService] Sending ${channelType} to ${recipient}: [${title}] ${message}`);
    }

    return {
      success: true,
      deliveredAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  return {
    dispatchNotification: dispatchNotification
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = NotificationDomainService;
}
