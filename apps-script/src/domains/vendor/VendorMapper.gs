/**
 * Body & Paint Management System (BPMS) - VendorMapper
 * 
 * Maps between Spreadsheet Rows, VendorEntity instances, and VendorResponse DTOs.
 * 
 * @module VendorMapper
 */

const VendorMapper = (function () {
  'use strict';

  function rowToEntity(row) {
    if (!row) return null;
    if (typeof VendorEntity === 'undefined') throw new Error('VendorEntity required');

    return VendorEntity.create({
      vendorId: row.vendorId || row.id || '',
      vendorCode: row.vendorCode || '',
      vendorName: row.vendorName || row.name || '',
      vendorType: row.vendorType || 'SUB_CONTRACTOR',
      contactPerson: row.contactPerson || '',
      phone: row.phone || '',
      email: row.email || '',
      dailyCapacity: Number(row.dailyCapacity || 5),
      activeJobsCount: Number(row.activeJobsCount || 0),
      rating: Number(row.rating || 5.0),
      isAvailable: row.isAvailable !== false && row.isAvailable !== 'FALSE',
      specialization: typeof row.specialization === 'string' ? row.specialization.split(',') : (Array.isArray(row.specialization) ? row.specialization : ['PAINTING'])
    });
  }

  function entityToRow(entity) {
    if (!entity) return null;
    const dto = typeof entity.toDTO === 'function' ? entity.toDTO() : entity;

    return {
      vendorId: dto.vendorId,
      vendorCode: dto.vendorCode,
      vendorName: dto.vendorName,
      vendorType: dto.vendorType,
      contactPerson: dto.contactPerson,
      phone: dto.phone,
      email: dto.email,
      dailyCapacity: dto.dailyCapacity,
      activeJobsCount: dto.activeJobsCount,
      rating: dto.rating,
      isAvailable: dto.isAvailable,
      specialization: Array.isArray(dto.specialization) ? dto.specialization.join(',') : dto.specialization,
      updatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  function entityToResponse(entity) {
    if (typeof VendorResponse === 'undefined') throw new Error('VendorResponse DTO required');
    return VendorResponse.create(entity);
  }

  return {
    rowToEntity: rowToEntity,
    entityToRow: entityToRow,
    entityToResponse: entityToResponse
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VendorMapper;
}
