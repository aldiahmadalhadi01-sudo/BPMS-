/**
 * Body & Paint Management System (BPMS) - Audit Event Listener
 * 
 * Captures ALL domain events ('*') and logs them into an immutable AUDIT_LOG.
 * 
 * @module AuditListener
 */

const AuditListener = (function () {
  'use strict';

  function onAnyEvent(event) {
    if (!event) return;

    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[AuditListener] Logging Domain Event '${event.eventName}' (${event.eventId})`);
    }

    if (typeof BaseRepository !== 'undefined' && BaseRepository.create) {
      try {
        const auditSheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.AUDIT_LOG || 'AUDIT_LOG' : 'AUDIT_LOG';
        const repo = BaseRepository.create(auditSheet, 'auditId');
        repo.save({
          eventId: event.eventId,
          eventName: event.eventName,
          occurredAt: event.occurredAt,
          payloadJson: JSON.stringify(event.payload || {}),
          metadataJson: JSON.stringify(event.metadata || {}),
          loggedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
        });
      } catch (e) {
        // Safe fail-silent for audit writes to avoid disrupting main flow
        if (typeof Logger !== 'undefined' && Logger.warn) {
          Logger.warn(`[AuditListener] Could not write to AUDIT_LOG sheet: ${e.message}`);
        }
      }
    }
  }

  function register() {
    if (typeof EventBus === 'undefined') return;
    EventBus.subscribe('*', onAnyEvent);
  }

  return {
    register: register,
    onAnyEvent: onAnyEvent
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AuditListener;
}
