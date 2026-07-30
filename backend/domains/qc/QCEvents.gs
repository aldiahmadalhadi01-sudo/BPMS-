/**
 * Body & Paint Management System (BPMS) - QCEvents
 * 
 * Factory helper for Quality Control Domain Events.
 * 
 * @module QCEvents
 */

const QCEvents = (function () {
  'use strict';

  function createQCApprovedEvent(qcDTO, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('QCApproved', qcDTO, { actorId: actorId || 'SYSTEM' });
  }

  function createQCRejectedEvent(qcDTO, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('QCRejected', qcDTO, { actorId: actorId || 'SYSTEM' });
  }

  return {
    createQCApprovedEvent: createQCApprovedEvent,
    createQCRejectedEvent: createQCRejectedEvent
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = QCEvents;
}
