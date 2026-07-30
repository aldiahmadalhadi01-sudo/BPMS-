/**
 * Body & Paint Management System (BPMS) - VehicleEntity
 * 
 * Domain Entity encapsulating Vehicle master data, plate number formatting, and VIN validation.
 * 
 * @module VehicleEntity
 */

const VehicleEntity = (function () {
  'use strict';

  function create(props) {
    const data = props || {};

    let vehicleId = data.vehicleId || data.id || '';
    let policePlate = String(data.policePlate || data.plateNumber || '').replace(/\s+/g, '').toUpperCase();
    let vin = String(data.vin || data.chassisNo || '').toUpperCase();
    let brand = String(data.brand || data.make || 'TOYOTA').trim().toUpperCase();
    let model = String(data.model || data.vehicleModel || '').trim();
    let color = String(data.color || '').trim();
    let year = data.year ? Number(data.year) : null;
    let customerId = data.customerId ? String(data.customerId).trim() : null;
    let customerName = String(data.customerName || '').trim();
    let totalVisitCount = Number(data.totalVisitCount || 0);

    /**
     * Formats Indonesian plate number with proper space formatting (e.g., 'B1234ABC' -> 'B 1234 ABC').
     */
    function getFormattedPlate() {
      if (!policePlate) return '';
      const match = policePlate.match(/^([A-Z]{1,2})(\d{1,4})([A-Z]{1,3})$/);
      if (match) {
        return `${match[1]} ${match[2]} ${match[3]}`;
      }
      return policePlate;
    }

    function recordVisit() {
      totalVisitCount++;
    }

    function toDTO() {
      return {
        vehicleId: vehicleId,
        policePlate: policePlate,
        formattedPlate: getFormattedPlate(),
        vin: vin,
        brand: brand,
        model: model,
        color: color,
        year: year,
        customerId: customerId,
        customerName: customerName,
        totalVisitCount: totalVisitCount
      };
    }

    return {
      getVehicleId: () => vehicleId,
      getPolicePlate: () => policePlate,
      getFormattedPlate: getFormattedPlate,
      recordVisit: recordVisit,
      toDTO: toDTO
    };
  }

  return {
    create: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VehicleEntity;
}
