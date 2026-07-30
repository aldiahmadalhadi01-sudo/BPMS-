/**
 * Body & Paint Management System (BPMS) - TimelineResponse DTO
 * 
 * Standardized Response DTO for Timeline Transition logs.
 * 
 * @module TimelineResponse
 */

const TimelineResponse = (function () {
  'use strict';

  function create(entityOrData) {
    if (!entityOrData) return null;
    const d = typeof entityOrData.toDTO === 'function' ? entityOrData.toDTO() : entityOrData;

    const instance = {
      timelineId: d.timelineId || d.id || '',
      jobId: d.jobId || '',
      stageCode: d.stageCode || d.toStage || '',
      fromStage: d.fromStage || '',
      toStage: d.toStage || d.stageCode || '',
      fromStatus: d.fromStatus || '',
      toStatus: d.toStatus || '',
      changedBy: d.changedBy || d.actorId || 'SYSTEM',
      remarks: d.remarks || '',
      changedAt: d.changedAt || d.createdAt || ''
    };

    return Object.freeze(instance);
  }

  function createList(items) {
    if (!Array.isArray(items)) return [];
    return items.map(create).filter(Boolean);
  }

  return {
    create: create,
    fromEntity: create,
    createList: createList
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = TimelineResponse;
}
