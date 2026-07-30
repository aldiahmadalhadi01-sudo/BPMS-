/**
 * Body & Paint Management System (BPMS) - JobMoveRequest DTO
 * 
 * Immutable Request DTO for advancing/moving a Job to a new stage in Digital JPCB.
 * 
 * @module JobMoveRequest
 */

const JobMoveRequest = (function () {
  'use strict';

  function create(raw) {
    const data = raw || {};
    const errors = [];

    if (!data.jobId) errors.push('jobId is required');
    if (!data.toStage && !data.targetStage && !data.stageCode) errors.push('toStage is required');

    if (errors.length > 0) {
      const err = new Error(`[JobMoveRequest] Validation Failed: ${errors.join('; ')}`);
      err.validationErrors = errors;
      throw err;
    }

    const instance = {
      jobId: String(data.jobId).trim(),
      toStage: String(data.toStage || data.targetStage || data.stageCode).trim().toUpperCase(),
      fromStage: data.fromStage ? String(data.fromStage).trim().toUpperCase() : undefined,
      technicianId: data.technicianId ? String(data.technicianId).trim() : undefined,
      stallId: data.stallId ? String(data.stallId).trim() : undefined,
      actorId: String(data.actorId || data.userId || 'SYSTEM').trim(),
      remarks: String(data.remarks || '').trim()
    };

    return Object.freeze(instance);
  }

  return {
    create: create,
    fromRaw: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobMoveRequest;
}
