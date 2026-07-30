/**
 * Body & Paint Management System (BPMS) - VendorCreateRequest DTO
 * 
 * Immutable Request DTO for creating/registering sub-contractor vendors.
 * 
 * @module VendorCreateRequest
 */

const VendorCreateRequest = (function () {
  'use strict';

  function create(raw) {
    const data = raw || {};
    const errors = [];

    if (!data.vendorName && !data.name) errors.push('vendorName is required');

    if (errors.length > 0) {
      const err = new Error(`[VendorCreateRequest] Validation Failed: ${errors.join('; ')}`);
      err.validationErrors = errors;
      throw err;
    }

    const instance = {
      vendorCode: data.vendorCode ? String(data.vendorCode).trim().toUpperCase() : undefined,
      vendorName: String(data.vendorName || data.name).trim(),
      vendorType: String(data.vendorType || 'SUB_CONTRACTOR').trim().toUpperCase(),
      contactPerson: String(data.contactPerson || '').trim(),
      phone: String(data.phone || '').trim(),
      email: String(data.email || '').trim().toLowerCase(),
      address: String(data.address || '').trim(),
      dailyCapacity: Number(data.dailyCapacity || 5),
      specialization: Array.isArray(data.specialization) ? data.specialization : (data.specialization ? [data.specialization] : ['PAINTING', 'BODY'])
    };

    return Object.freeze(instance);
  }

  return {
    create: create,
    fromRaw: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VendorCreateRequest;
}
