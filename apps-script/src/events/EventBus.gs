/**
 * Body & Paint Management System (BPMS) - Event Bus
 * 
 * In-memory Event Bus providing decoupled Publish/Subscribe capabilities for Domain Events.
 * Supports synchronous event execution, wildcards ('*'), listener error isolation,
 * and dispatch tracking for audit trails.
 * 
 * @module EventBus
 */

const EventBus = (function () {
  'use strict';

  const listeners = {};
  const globalListeners = [];
  const eventHistory = [];
  const MAX_HISTORY = 100;

  /**
   * Subscribes a listener callback to a specific domain event.
   * 
   * @param {string} eventName - Target event name (e.g., 'JobMoved', 'QCApproved').
   * @param {Function} handler - Listener function receiving the DomainEvent.
   * @returns {Function} Unsubscribe function.
   */
  function subscribe(eventName, handler) {
    if (!eventName || typeof handler !== 'function') {
      throw new Error('[EventBus] Valid eventName and handler function required for subscription');
    }

    if (eventName === '*') {
      globalListeners.push(handler);
      return function unsubscribeGlobal() {
        const idx = globalListeners.indexOf(handler);
        if (idx !== -1) globalListeners.splice(idx, 1);
      };
    }

    if (!listeners[eventName]) {
      listeners[eventName] = [];
    }

    listeners[eventName].push(handler);

    return function unsubscribe() {
      if (listeners[eventName]) {
        const idx = listeners[eventName].indexOf(handler);
        if (idx !== -1) listeners[eventName].splice(idx, 1);
      }
    };
  }

  /**
   * Publishes a Domain Event synchronously to all registered listeners.
   * Exceptions in individual listeners are isolated and logged to prevent cascade failures.
   * 
   * @param {Object} event - DomainEvent object created via DomainEvent.create.
   * @returns {Object} Publish summary result { eventId, handlerCount, successCount, errorCount }.
   */
  function publish(event) {
    if (!event || !event.eventName) {
      if (typeof Logger !== 'undefined' && Logger.warn) {
        Logger.warn('[EventBus] Invalid event dispatched to publish');
      }
      return { handlerCount: 0, successCount: 0, errorCount: 0 };
    }

    const eventName = event.eventName;
    const targetListeners = (listeners[eventName] || []).concat(globalListeners);

    let successCount = 0;
    let errorCount = 0;

    targetListeners.forEach(handler => {
      try {
        handler(event);
        successCount++;
      } catch (err) {
        errorCount++;
        const errMsg = err && err.message ? err.message : String(err);
        if (typeof Logger !== 'undefined' && Logger.error) {
          Logger.error(`[EventBus] Error in listener for event '${eventName}': ${errMsg}`);
        }
      }
    });

    // Store in history ring buffer
    eventHistory.push({
      eventId: event.eventId,
      eventName: event.eventName,
      occurredAt: event.occurredAt,
      deliveredTo: successCount,
      failed: errorCount
    });

    if (eventHistory.length > MAX_HISTORY) {
      eventHistory.shift();
    }

    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[EventBus] Published '${eventName}' (${event.eventId}) to ${targetListeners.length} listener(s). Success: ${successCount}, Failed: ${errorCount}`);
    }

    return {
      eventId: event.eventId,
      eventName: eventName,
      handlerCount: targetListeners.length,
      successCount: successCount,
      errorCount: errorCount
    };
  }

  /**
   * Resets all registered listeners and clears event history (for testing or re-initialization).
   */
  function clearAll() {
    Object.keys(listeners).forEach(key => delete listeners[key]);
    globalListeners.length = 0;
    eventHistory.length = 0;
  }

  /**
   * Returns recent event history ring buffer.
   * 
   * @returns {Array<Object>}
   */
  function getHistory() {
    return eventHistory.slice();
  }

  return {
    subscribe: subscribe,
    publish: publish,
    clearAll: clearAll,
    getHistory: getHistory
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = EventBus;
}
