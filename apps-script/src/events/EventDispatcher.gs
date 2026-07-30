/**
 * Body & Paint Management System (BPMS) - Event Dispatcher
 * 
 * High-level Event Dispatcher providing convenient factory method integration
 * with DomainEvent and EventBus.
 * 
 * @module EventDispatcher
 */

const EventDispatcher = (function () {
  'use strict';

  /**
   * Constructs a DomainEvent and dispatches it directly through the EventBus.
   * 
   * @param {string} eventName - Domain event type name.
   * @param {Object} payload - Event payload data.
   * @param {Object} [metadata] - Optional event metadata.
   * @returns {Object} Result summary from EventBus.publish.
   */
  function dispatch(eventName, payload, metadata) {
    if (typeof DomainEvent === 'undefined' || typeof EventBus === 'undefined') {
      throw new Error('[EventDispatcher] DomainEvent and EventBus must be loaded');
    }

    const event = DomainEvent.create(eventName, payload, metadata);
    return EventBus.publish(event);
  }

  /**
   * Dispatches an existing DomainEvent instance through the EventBus.
   * 
   * @param {Object} domainEvent 
   * @returns {Object} Result summary from EventBus.publish.
   */
  function dispatchEvent(domainEvent) {
    if (typeof EventBus === 'undefined') {
      throw new Error('[EventDispatcher] EventBus must be loaded');
    }
    return EventBus.publish(domainEvent);
  }

  /**
   * Dispatches an array of domain events sequentially.
   * 
   * @param {Array<Object>} events - Array of DomainEvent objects or event descriptor objects { eventName, payload, metadata }.
   * @returns {Array<Object>} Array of dispatch results.
   */
  function dispatchBatch(events) {
    if (!Array.isArray(events)) return [];
    return events.map(evt => {
      if (evt && evt.eventId && evt.eventName) {
        return dispatchEvent(evt);
      } else if (evt && evt.eventName) {
        return dispatch(evt.eventName, evt.payload, evt.metadata);
      }
      return null;
    }).filter(Boolean);
  }

  return {
    dispatch: dispatch,
    dispatchEvent: dispatchEvent,
    dispatchBatch: dispatchBatch
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = EventDispatcher;
}
