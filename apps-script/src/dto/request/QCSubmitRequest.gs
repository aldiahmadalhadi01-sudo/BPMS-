/**
 * Body & Paint Management System (BPMS) - QCSubmitRequest DTO
 * 
 * Immutable Request DTO for submitting Quality Control stage inspection results.
 * 
 * @module QCSubmitRequest
 */

const QCSubmitRequest = (function () {
  'use strict';

  function create(raw) {
    const data = raw || {};
    const errors = [];

    if (!data.jobId) errors.push('jobId is required');
    if (!data.stageCode) errors.push('stageCode is required');

    if (errors.length > 0) {
      const err = new Error(`[QCSubmitRequest] Validation Failed: ${errors.join('; ')}`);
      err.validationErrors = errors;
      throw err;
    }

    const instance = {
      jobId: String(data.jobId).trim(),
      stageCode: String(data.stageCode).trim().toUpperCase(),
      inspectorId: String(data.inspectorId || data.qcUserId || 'SYSTEM').trim(),
      isPassed: Boolean(data.isPassed !== false && data.isPassed !== 'false' && data.passed !== false),
      defectCount: Number(data.defectCount || 0),
      defectDetails: Array.isArray(data.defectDetails) ? data.defectDetails : [],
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
  module.exports = QCSubmitRequest;
}
