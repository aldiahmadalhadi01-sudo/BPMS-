/**
 * Body & Paint Management System (BPMS) - QCResponse DTO
 * 
 * Standardized Response DTO for Quality Control Inspection records.
 * 
 * @module QCResponse
 */

const QCResponse = (function () {
  'use strict';

  function create(entityOrData) {
    if (!entityOrData) return null;
    const d = typeof entityOrData.toDTO === 'function' ? entityOrData.toDTO() : entityOrData;

    const instance = {
      qcId: d.qcId || d.id || '',
      jobId: d.jobId || '',
      stageCode: d.stageCode || '',
      inspectorId: d.inspectorId || '',
      isPassed: Boolean(d.isPassed),
      defectCount: Number(d.defectCount || 0),
      defectDetails: Array.isArray(d.defectDetails) ? d.defectDetails : [],
      remarks: d.remarks || '',
      inspectedAt: d.inspectedAt || d.createdAt || ''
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
  module.exports = QCResponse;
}
