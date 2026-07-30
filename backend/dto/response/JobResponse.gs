/**
 * Body & Paint Management System (BPMS) - JobResponse DTO
 * 
 * Standardized Response DTO for Work Order data returned by API endpoints.
 * Guarantees schema stability and field masking for frontend consumers.
 * 
 * @module JobResponse
 */

const JobResponse = (function () {
  'use strict';

  function create(entityOrData) {
    if (!entityOrData) return null;

    const d = typeof entityOrData.toDTO === 'function' ? entityOrData.toDTO() : entityOrData;

    const instance = {
      jobId: d.jobId || '',
      jobNo: d.jobNo || d.jobId || '',
      policePlate: d.policePlate || d.plateNumber || '',
      vin: d.vin || d.chassisNo || '',
      vehicleModel: d.vehicleModel || '',
      customerName: d.customerName || '',
      customerPhone: d.customerPhone || '',
      saUserId: d.saUserId || '',
      insuranceId: d.insuranceId || null,
      vendorId: d.vendorId || null,
      repairLevel: d.repairLevel || 'LIGHT',
      priority: d.priority || 'NORMAL',
      currentStage: d.currentStage || 'INTAKE',
      currentStatus: d.currentStatus || 'IN_PROGRESS',
      entryDate: d.entryDate || '',
      promisedDeliveryDate: d.promisedDeliveryDate || null,
      actualDeliveryDate: d.actualDeliveryDate || null,
      isSlaBreached: Boolean(d.isSlaBreached),
      isStopped: Boolean(d.isStopped),
      remarks: d.remarks || '',
      updatedAt: d.updatedAt || ''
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
  module.exports = JobResponse;
}
