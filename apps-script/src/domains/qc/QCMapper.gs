/**
 * Body & Paint Management System (BPMS) - QCMapper
 * 
 * Maps between Spreadsheet Rows, QCEntity instances, and QCResponse DTOs.
 * 
 * @module QCMapper
 */

const QCMapper = (function () {
  'use strict';

  function rowToEntity(row) {
    if (!row) return null;
    if (typeof QCEntity === 'undefined') throw new Error('QCEntity required');

    return QCEntity.create({
      qcId: row.qcId || row.id || '',
      jobId: row.jobId || '',
      stageCode: row.stageCode || '',
      inspectorId: row.inspectorId || row.qcUserId || '',
      isPassed: row.isPassed === true || row.isPassed === 'TRUE',
      defectCount: Number(row.defectCount || 0),
      defectDetails: typeof row.defectDetails === 'string' ? JSON.parse(row.defectDetails) : (Array.isArray(row.defectDetails) ? row.defectDetails : []),
      remarks: row.remarks || '',
      inspectedAt: row.inspectedAt || row.createdAt || ''
    });
  }

  function entityToRow(entity) {
    if (!entity) return null;
    const dto = typeof entity.toDTO === 'function' ? entity.toDTO() : entity;

    return {
      qcId: dto.qcId,
      jobId: dto.jobId,
      stageCode: dto.stageCode,
      inspectorId: dto.inspectorId,
      isPassed: dto.isPassed,
      defectCount: dto.defectCount,
      defectDetails: JSON.stringify(dto.defectDetails || []),
      remarks: dto.remarks,
      inspectedAt: dto.inspectedAt,
      updatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  function entityToResponse(entity) {
    if (typeof QCResponse === 'undefined') throw new Error('QCResponse DTO required');
    return QCResponse.create(entity);
  }

  return {
    rowToEntity: rowToEntity,
    entityToRow: entityToRow,
    entityToResponse: entityToResponse
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = QCMapper;
}
