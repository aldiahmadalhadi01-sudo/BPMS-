/**
 * Body & Paint Management System (BPMS) - CustomerEvents
 * 
 * Factory helper for Customer Domain Events.
 * 
 * @module CustomerEvents
 */

const CustomerEvents = (function () {
  'use strict';

  function createCustomerCreatedEvent(customerDTO, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('CustomerCreated', customerDTO, { actorId: actorId || 'SYSTEM' });
  }

  function createCustomerUpdatedEvent(customerDTO, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('CustomerUpdated', customerDTO, { actorId: actorId || 'SYSTEM' });
  }

  return {
    createCustomerCreatedEvent: createCustomerCreatedEvent,
    createCustomerUpdatedEvent: createCustomerUpdatedEvent
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CustomerEvents;
}
