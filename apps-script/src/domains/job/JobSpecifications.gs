/**
 * Body & Paint Management System (BPMS) - JobSpecifications
 * 
 * Domain Specification pattern implementations for filter and predicate evaluations.
 * 
 * @module JobSpecifications
 */

const JobSpecifications = (function () {
  'use strict';

  function isSatisfiedByActive(jobEntity) {
    if (!jobEntity) return false;
    const stage = jobEntity.getCurrentStage ? jobEntity.getCurrentStage() : jobEntity.currentStage;
    const status = jobEntity.getCurrentStatus ? jobEntity.getCurrentStatus() : jobEntity.currentStatus;
    return stage !== 'DELIVERED' && status !== 'CANCELLED';
  }

  function isSatisfiedBySlaBreached(jobEntity) {
    if (!jobEntity) return false;
    return typeof jobEntity.isSlaBreached === 'function' ? jobEntity.isSlaBreached() : Boolean(jobEntity.isSlaBreached);
  }

  function isSatisfiedByOnHold(jobEntity) {
    if (!jobEntity) return false;
    return typeof jobEntity.isStopped === 'function' ? jobEntity.isStopped() : Boolean(jobEntity.isStopped);
  }

  return {
    isSatisfiedByActive: isSatisfiedByActive,
    isSatisfiedBySlaBreached: isSatisfiedBySlaBreached,
    isSatisfiedByOnHold: isSatisfiedByOnHold
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobSpecifications;
}
