/**
 * Body & Paint Management System (BPMS) - Job Domain Events
 * 
 * Factory helper for all Job domain events.
 * 
 * @module JobEvents
 */

const JobEvents = (function () {
  'use strict';

  function createJobCreatedEvent(jobDTO, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('JobCreated', jobDTO, { actorId: actorId || jobDTO.saUserId || 'SYSTEM' });
  }

  function createJobMovedEvent(jobId, fromStage, toStage, actorId, remarks) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('JobMoved', {
      jobId: jobId,
      fromStage: fromStage,
      toStage: toStage,
      remarks: remarks || ''
    }, { actorId: actorId || 'SYSTEM' });
  }

  function createJobCompletedEvent(jobId, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('JobCompleted', { jobId: jobId }, { actorId: actorId || 'SYSTEM' });
  }

  function createJobStoppedEvent(jobId, reason, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('JobStopped', { jobId: jobId, reason: reason }, { actorId: actorId || 'SYSTEM' });
  }

  function createJobResumedEvent(jobId, actorId) {
    if (typeof DomainEvent === 'undefined') throw new Error('DomainEvent required');
    return DomainEvent.create('JobResumed', { jobId: jobId }, { actorId: actorId || 'SYSTEM' });
  }

  return {
    createJobCreatedEvent: createJobCreatedEvent,
    createJobMovedEvent: createJobMovedEvent,
    createJobCompletedEvent: createJobCompletedEvent,
    createJobStoppedEvent: createJobStoppedEvent,
    createJobResumedEvent: createJobResumedEvent
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobEvents;
}
