/**
 * Body & Paint Management System (BPMS) - JobCreateRequest DTO
 * 
 * Immutable Request DTO for Work Order Intake / Job Creation.
 * Performs rigorous input validation and sanitize operations before domain processing.
 * 
 * @module JobCreateRequest
 */

const JobCreateRequest = (function () {
  'use strict';

  function create(raw) {
    const data = raw || {};
    const errors = [];

    // Required fields validation
    if (!data.policePlate && !data.plateNumber && !data.plate) {
      errors.push('policePlate (Vehicle License Plate) is required');
    }

    if (!data.vehicleModel && !data.model) {
      errors.push('vehicleModel is required');
    }

    if (!data.saUserId && !data.saId) {
      errors.push('saUserId (Service Advisor ID) is required');
    }

    if (errors.length > 0) {
      const err = new Error(`[JobCreateRequest] Validation Failed: ${errors.join('; ')}`);
      err.validationErrors = errors;
      throw err;
    }

    const policePlate = String(data.policePlate || data.plateNumber || data.plate || '').trim().toUpperCase();
    const vin = String(data.vin || data.chassisNo || '').trim().toUpperCase();
    const customerName = String(data.customerName || data.ownerName || '').trim();
    const customerPhone = String(data.customerPhone || data.phone || '').trim();
    const saUserId = String(data.saUserId || data.saId || '').trim();
    const insuranceId = data.insuranceId ? String(data.insuranceId).trim() : null;
    const vendorId = data.vendorId ? String(data.vendorId).trim() : null;
    const repairLevel = String(data.repairLevel || data.repairCategory || 'LIGHT').toUpperCase();
    const priority = String(data.priority || 'NORMAL').toUpperCase();
    const promisedDeliveryDate = data.promisedDeliveryDate ? new Date(data.promisedDeliveryDate).toISOString() : null;
    const initialStage = String(data.initialStage || data.currentStage || 'INTAKE').toUpperCase();
    const remarks = String(data.remarks || '').trim();
    const damageItems = Array.isArray(data.damageItems) ? data.damageItems : [];
    const processItems = Array.isArray(data.processItems) ? data.processItems : [];

    const instance = {
      policePlate: policePlate,
      vin: vin,
      vehicleModel: String(data.vehicleModel || data.model || '').trim(),
      customerName: customerName,
      customerPhone: customerPhone,
      saUserId: saUserId,
      insuranceId: insuranceId,
      vendorId: vendorId,
      repairLevel: repairLevel,
      priority: priority,
      promisedDeliveryDate: promisedDeliveryDate,
      initialStage: initialStage,
      remarks: remarks,
      damageItems: damageItems,
      processItems: processItems
    };

    return Object.freeze(instance);
  }

  return {
    create: create,
    fromRaw: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobCreateRequest;
}
