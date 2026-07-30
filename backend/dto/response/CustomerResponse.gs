/**
 * Body & Paint Management System (BPMS) - CustomerResponse DTO
 * 
 * Standardized Response DTO for Customer information.
 * 
 * @module CustomerResponse
 */

const CustomerResponse = (function () {
  'use strict';

  function create(entityOrData) {
    if (!entityOrData) return null;
    const d = typeof entityOrData.toDTO === 'function' ? entityOrData.toDTO() : entityOrData;

    const instance = {
      customerId: d.customerId || d.id || '',
      name: d.name || d.customerName || '',
      phone: d.phone || '',
      email: d.email || '',
      customerType: d.customerType || 'INDIVIDUAL',
      identityNumber: d.identityNumber || d.nik || '',
      address: d.address || '',
      city: d.city || '',
      totalJobs: Number(d.totalJobs || 0)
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
  module.exports = CustomerResponse;
}
