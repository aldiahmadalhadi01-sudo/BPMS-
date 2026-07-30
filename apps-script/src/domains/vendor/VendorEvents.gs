/**
 * Body & Paint Management System (BPMS) - VendorEvents
 * 
 * Factory helper for Vendor Domain Events.
 * 
 * @module VendorEvents
 */

const VendorEvents = (function () {
  'use strict';

  function createVendorCreatedEvent(vendorDTO, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('VendorCreated', vendorDTO, { actorId: actorId || 'SYSTEM' });
  }

  function createVendorAssignedEvent(vendorId, jobId, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('VendorAssigned', { vendorId: vendorId, jobId: jobId }, { actorId: actorId || 'SYSTEM' });
  }

  return {
    createVendorCreatedEvent: createVendorCreatedEvent,
    createVendorAssignedEvent: createVendorAssignedEvent
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VendorEvents;
}
