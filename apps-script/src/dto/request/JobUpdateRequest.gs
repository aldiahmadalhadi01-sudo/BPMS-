/**
 * Body & Paint Management System (BPMS) - JobUpdateRequest DTO
 * 
 * Immutable Request DTO for updating Job Header metadata.
 * 
 * @module JobUpdateRequest
 */

const JobUpdateRequest = (function () {
  'use strict';

  function create(raw) {
    const data = raw || {};
    if (!data.jobId) {
      throw new Error('[JobUpdateRequest] jobId is required for update');
    }

    const instance = {
      jobId: String(data.jobId).trim(),
      saUserId: data.saUserId ? String(data.saUserId).trim() : undefined,
      vendorId: data.vendorId ? String(data.vendorId).trim() : undefined,
      priority: data.priority ? String(data.priority).toUpperCase() : undefined,
      repairLevel: data.repairLevel ? String(data.repairLevel).toUpperCase() : undefined,
      promisedDeliveryDate: data.promisedDeliveryDate ? new Date(data.promisedDeliveryDate).toISOString() : undefined,
      remarks: data.remarks !== undefined ? String(data.remarks).trim() : undefined
    };

    return Object.freeze(instance);
  }

  return {
    create: create,
    fromRaw: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobUpdateRequest;
}
