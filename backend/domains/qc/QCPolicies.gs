/**
 * Body & Paint Management System (BPMS) - QCPolicies
 * 
 * Domain policy rules governing Quality Control pass criteria.
 * 
 * @module QCPolicies
 */

const QCPolicies = (function () {
  'use strict';

  function isQCApprovalPermitted(defectCount, criticalDefectsCount) {
    if (Number(criticalDefectsCount || 0) > 0) return false;
    return Number(defectCount || 0) === 0;
  }

  return {
    isQCApprovalPermitted: isQCApprovalPermitted
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = QCPolicies;
}
