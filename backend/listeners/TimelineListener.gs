/**
 * Body & Paint Management System (BPMS) - Timeline Event Listener
 * 
 * Subscribes to job lifecycle events and records timeline history items in TimelineRepository.
 * 
 * @module TimelineListener
 */

const TimelineListener = (function () {
  'use strict';

  function onJobCreated(event) {
    if (typeof TimelineRepository !== 'undefined' && TimelineRepository.recordTimelineTransition) {
      TimelineRepository.recordTimelineTransition({
        jobId: event.payload.jobId,
        stageCode: event.payload.currentStage || 'INTAKE',
        fromStatus: 'NONE',
        toStatus: 'IN_PROGRESS',
        changedBy: event.payload.saUserId || 'SYSTEM',
        remarks: 'Job intake recorded',
        changedAt: event.occurredAt
      });
    }
  }

  function onJobMoved(event) {
    if (typeof TimelineRepository !== 'undefined' && TimelineRepository.recordTimelineTransition) {
      TimelineRepository.recordTimelineTransition({
        jobId: event.payload.jobId,
        stageCode: event.payload.toStage,
        fromStage: event.payload.fromStage,
        toStage: event.payload.toStage,
        fromStatus: event.payload.fromStatus || 'IN_PROGRESS',
        toStatus: event.payload.toStatus || 'IN_PROGRESS',
        changedBy: event.payload.actorId || 'SYSTEM',
        remarks: event.payload.remarks || `Stage changed to ${event.payload.toStage}`,
        changedAt: event.occurredAt
      });
    }
  }

  function onJobCompleted(event) {
    if (typeof TimelineRepository !== 'undefined' && TimelineRepository.recordTimelineTransition) {
      TimelineRepository.recordTimelineTransition({
        jobId: event.payload.jobId,
        stageCode: event.payload.stageCode || 'FINAL_INSPECTION',
        fromStatus: 'IN_PROGRESS',
        toStatus: 'COMPLETED',
        changedBy: event.payload.actorId || 'SYSTEM',
        remarks: 'Work Order completed and marked ready for delivery',
        changedAt: event.occurredAt
      });
    }
  }

  function register() {
    if (typeof EventBus === 'undefined') return;
    EventBus.subscribe('JobCreated', onJobCreated);
    EventBus.subscribe('JobMoved', onJobMoved);
    EventBus.subscribe('JobCompleted', onJobCompleted);
  }

  return {
    register: register,
    onJobCreated: onJobCreated,
    onJobMoved: onJobMoved,
    onJobCompleted: onJobCompleted
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = TimelineListener;
}
