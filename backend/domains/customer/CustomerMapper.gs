/**
 * Body & Paint Management System (BPMS) - CustomerMapper
 * 
 * Maps between Spreadsheet Rows, CustomerEntity instances, and CustomerResponse DTOs.
 * 
 * @module CustomerMapper
 */

const CustomerMapper = (function () {
  'use strict';

  function rowToEntity(row) {
    if (!row) return null;
    if (typeof CustomerEntity === 'undefined') throw new Error('CustomerEntity required');

    return CustomerEntity.create({
      customerId: row.customerId || row.id || '',
      name: row.name || row.customerName || '',
      phone: row.phone || '',
      email: row.email || '',
      customerType: row.customerType || 'INDIVIDUAL',
      identityNumber: row.identityNumber || row.nik || '',
      address: row.address || '',
      city: row.city || '',
      totalJobs: Number(row.totalJobs || 0)
    });
  }

  function entityToRow(entity) {
    if (!entity) return null;
    const dto = typeof entity.toDTO === 'function' ? entity.toDTO() : entity;

    return {
      customerId: dto.customerId,
      name: dto.name,
      phone: dto.phone,
      email: dto.email,
      customerType: dto.customerType,
      identityNumber: dto.identityNumber,
      address: dto.address,
      city: dto.city,
      totalJobs: dto.totalJobs,
      updatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  function entityToResponse(entity) {
    if (typeof CustomerResponse === 'undefined') throw new Error('CustomerResponse DTO required');
    return CustomerResponse.create(entity);
  }

  return {
    rowToEntity: rowToEntity,
    entityToRow: entityToRow,
    entityToResponse: entityToResponse
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CustomerMapper;
}
