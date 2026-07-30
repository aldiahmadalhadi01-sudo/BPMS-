/**
 * Body & Paint Management System (BPMS) - VendorResponse DTO
 * 
 * Standardized Response DTO for Sub-Contractor Vendor details.
 * 
 * @module VendorResponse
 */

const VendorResponse = (function () {
  'use strict';

  function create(entityOrData) {
    if (!entityOrData) return null;
    const d = typeof entityOrData.toDTO === 'function' ? entityOrData.toDTO() : entityOrData;

    const instance = {
      vendorId: d.vendorId || d.id || '',
      vendorCode: d.vendorCode || '',
      vendorName: d.vendorName || d.name || '',
      vendorType: d.vendorType || 'SUB_CONTRACTOR',
      contactPerson: d.contactPerson || '',
      phone: d.phone || '',
      email: d.email || '',
      dailyCapacity: Number(d.dailyCapacity || 0),
      activeJobsCount: Number(d.activeJobsCount || 0),
      rating: Number(d.rating || 5.0),
      isAvailable: Boolean(d.isAvailable !== false),
      specialization: Array.isArray(d.specialization) ? d.specialization : []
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
  module.exports = VendorResponse;
}
