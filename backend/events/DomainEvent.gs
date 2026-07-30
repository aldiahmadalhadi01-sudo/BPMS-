/**
 * Body & Paint Management System (BPMS) - Domain Event Base
 * 
 * Defines the standard contract and structure for all Domain Events in BPMS.
 * Every domain event captures a state change that occurred in the past.
 * 
 * @module DomainEvent
 */

const DomainEvent = (function () {
  'use strict';

  /**
   * Factory function to create an immutable Domain Event object.
   * 
   * @param {string} eventName - Name of the event (e.g. 'JobCreated', 'JobMoved').
   * @param {Object} payload - Domain-specific data associated with the event.
   * @param {Object} [metadata] - Optional metadata (actorId, correlationId, source).
   * @returns {Object} Read-only Domain Event instance.
   */
  function create(eventName, payload, metadata) {
    if (!eventName || typeof eventName !== 'string') {
      throw new Error('[DomainEvent] Event name must be a non-empty string');
    }

    const timestamp = typeof Utils !== 'undefined' && Utils.formatIsoDate
      ? Utils.formatIsoDate()
      : new Date().toISOString();

    const eventId = 'EVT-' + timestamp.replace(/[:.-]/g, '') + '-' + Math.floor(Math.random() * 10000);

    const eventInstance = {
      eventId: eventId,
      eventName: eventName,
      payload: Object.freeze(payload ? JSON.parse(JSON.stringify(payload)) : {}),
      occurredAt: timestamp,
      metadata: Object.freeze(Object.assign({
        source: 'BPMS-Domain',
        version: '1.0'
      }, metadata || {}))
    };

    return Object.freeze(eventInstance);
  }

  return {
    create: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DomainEvent;
}
