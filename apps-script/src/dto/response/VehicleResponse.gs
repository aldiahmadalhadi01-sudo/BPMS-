/**
 * Body & Paint Management System (BPMS) - VehicleResponse DTO
 * 
 * Standardized Response DTO for Vehicle Master data.
 * 
 * @module VehicleResponse
 */

const VehicleResponse = (function () {
  'use strict';

  function create(entityOrData) {
    if (!entityOrData) return null;
    const d = typeof entityOrData.toDTO === 'function' ? entityOrData.toDTO() : entityOrData;

    const instance = {
      vehicleId: d.vehicleId || d.id || '',
      policePlate: d.policePlate || d.plateNumber || '',
      vin: d.vin || d.chassisNo || '',
      brand: d.brand || d.make || 'TOYOTA',
      model: d.model || d.vehicleModel || '',
      color: d.color || '',
      year: d.year ? Number(d.year) : null,
      customerId: d.customerId || null,
      customerName: d.customerName || '',
      totalVisitCount: Number(d.totalVisitCount || 0)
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
  module.exports = VehicleResponse;
}
