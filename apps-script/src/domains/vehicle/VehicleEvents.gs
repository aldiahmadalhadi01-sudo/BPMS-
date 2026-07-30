/**
 * Body & Paint Management System (BPMS) - VehicleEvents
 * 
 * Factory helper for Vehicle Domain Events.
 * 
 * @module VehicleEvents
 */

const VehicleEvents = (function () {
  'use strict';

  function createVehicleRegisteredEvent(vehicleDTO, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('VehicleRegistered', vehicleDTO, { actorId: actorId || 'SYSTEM' });
  }

  function createVehicleUpdatedEvent(vehicleDTO, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('VehicleUpdated', vehicleDTO, { actorId: actorId || 'SYSTEM' });
  }

  return {
    createVehicleRegisteredEvent: createVehicleRegisteredEvent,
    createVehicleUpdatedEvent: createVehicleUpdatedEvent
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VehicleEvents;
}
