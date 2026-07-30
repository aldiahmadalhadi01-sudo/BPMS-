/**
 * Body & Paint Management System (BPMS) - QCEntity
 * 
 * Domain Entity encapsulating Quality Control inspection result, defect counters, and pass decision.
 * 
 * @module QCEntity
 */

const QCEntity = (function () {
  'use strict';

  function create(props) {
    const data = props || {};

    let qcId = data.qcId || data.id || '';
    let jobId = String(data.jobId || '').trim();
    let stageCode = String(data.stageCode || '').toUpperCase();
    let inspectorId = String(data.inspectorId || data.qcUserId || 'SYSTEM').trim();
    let isPassed = Boolean(data.isPassed !== false && data.isPassed !== 'false');
    let defectCount = Number(data.defectCount || 0);
    let defectDetails = Array.isArray(data.defectDetails) ? data.defectDetails : [];
    let remarks = String(data.remarks || '').trim();
    let inspectedAt = data.inspectedAt || (typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString());

    function toDTO() {
      return {
        qcId: qcId,
        jobId: jobId,
        stageCode: stageCode,
        inspectorId: inspectorId,
        isPassed: isPassed,
        defectCount: defectCount,
        defectDetails: defectDetails,
        remarks: remarks,
        inspectedAt: inspectedAt
      };
    }

    return {
      getQcId: () => qcId,
      getJobId: () => jobId,
      isPassed: () => isPassed,
      toDTO: toDTO
    };
  }

  return {
    create: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = QCEntity;
}
