/**
 * Body & Paint Management System (BPMS) - CustomerCreateRequest DTO
 * 
 * Immutable Request DTO for creating/updating customer profile records.
 * 
 * @module CustomerCreateRequest
 */

const CustomerCreateRequest = (function () {
  'use strict';

  function create(raw) {
    const data = raw || {};
    const errors = [];

    if (!data.name && !data.customerName) errors.push('customerName is required');

    if (errors.length > 0) {
      const err = new Error(`[CustomerCreateRequest] Validation Failed: ${errors.join('; ')}`);
      err.validationErrors = errors;
      throw err;
    }

    const instance = {
      name: String(data.name || data.customerName).trim(),
      phone: String(data.phone || '').trim(),
      email: String(data.email || '').trim().toLowerCase(),
      customerType: String(data.customerType || 'INDIVIDUAL').toUpperCase(),
      identityType: String(data.identityType || 'KTP').toUpperCase(),
      identityNumber: String(data.identityNumber || data.nik || '').trim(),
      address: String(data.address || '').trim(),
      city: String(data.city || '').trim()
    };

    return Object.freeze(instance);
  }

  return {
    create: create,
    fromRaw: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CustomerCreateRequest;
}
