/**
 * Body & Paint Management System (BPMS) - VehicleMapper
 * 
 * Maps between Spreadsheet Rows, VehicleEntity instances, and DTOs.
 * 
 * @module VehicleMapper
 */

const VehicleMapper = (function () {
  'use strict';

  function rowToEntity(row) {
    if (!row) return null;
    if (typeof VehicleEntity === 'undefined') throw new Error('VehicleEntity required');

    return VehicleEntity.create({
      vehicleId: row.vehicleId || row.id || '',
      policePlate: row.policePlate || row.plateNumber || '',
      vin: row.vin || row.chassisNo || '',
      brand: row.brand || row.make || 'TOYOTA',
      model: row.model || row.vehicleModel || '',
      color: row.color || '',
      year: row.year ? Number(row.year) : null,
      customerId: row.customerId || null,
      customerName: row.customerName || '',
      totalVisitCount: Number(row.totalVisitCount || 0)
    });
  }

  function entityToRow(entity) {
    if (!entity) return null;
    const dto = typeof entity.toDTO === 'function' ? entity.toDTO() : entity;

    return {
      vehicleId: dto.vehicleId,
      policePlate: dto.policePlate,
      vin: dto.vin,
      brand: dto.brand,
      model: dto.model,
      color: dto.color,
      year: dto.year,
      customerId: dto.customerId,
      customerName: dto.customerName,
      totalVisitCount: dto.totalVisitCount,
      updatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  function entityToResponse(entity) {
    if (typeof VehicleResponse === 'undefined') throw new Error('VehicleResponse DTO required');
    return VehicleResponse.create(entity);
  }

  return {
    rowToEntity: rowToEntity,
    entityToRow: entityToRow,
    entityToResponse: entityToResponse
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VehicleMapper;
}
