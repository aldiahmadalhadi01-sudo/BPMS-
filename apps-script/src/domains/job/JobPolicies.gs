/**
 * Body & Paint Management System (BPMS) - JobPolicies
 * 
 * Domain policy rules governing job stage transitions, SLA bounds, and max workshop capacity.
 * 
 * @module JobPolicies
 */

const JobPolicies = (function () {
  'use strict';

  const MAX_WORKSHOP_SIMULTANEOUS_JOBS = 50;

  /**
   * Validates if workshop capacity limit allows new job intake.
   * 
   * @param {number} activeJobsCount 
   * @returns {boolean}
   */
  function isWorkshopCapacityAvailable(activeJobsCount) {
    return Number(activeJobsCount || 0) < MAX_WORKSHOP_SIMULTANEOUS_JOBS;
  }

  /**
   * Enforces mandatory QC stage checks before final delivery stage.
   * 
   * @param {string} targetStage 
   * @param {boolean} isQCPassed 
   * @returns {boolean}
   */
  function canAdvanceToDelivery(targetStage, isQCPassed) {
    if (targetStage === 'READY_FOR_DELIVERY' || targetStage === 'DELIVERED') {
      return Boolean(isQCPassed);
    }
    return true;
  }

  return {
    MAX_WORKSHOP_SIMULTANEOUS_JOBS: MAX_WORKSHOP_SIMULTANEOUS_JOBS,
    isWorkshopCapacityAvailable: isWorkshopCapacityAvailable,
    canAdvanceToDelivery: canAdvanceToDelivery
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobPolicies;
}
