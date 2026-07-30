/**
 * Body & Paint Management System (BPMS) - JobMapper
 * 
 * Maps between Spreadsheet Rows, JobEntity instances, and DTO contracts.
 * 
 * @module JobMapper
 */

const JobMapper = (function () {
  'use strict';

  /**
   * Maps a raw Spreadsheet row record to a JobEntity instance.
   * 
   * @param {Object} row 
   * @returns {Object} JobEntity instance
   */
  function rowToEntity(row) {
    if (!row) return null;
    if (typeof JobEntity === 'undefined') throw new Error('JobEntity required');

    return JobEntity.create({
      jobId: row.jobId || row.jobNo || row.id || '',
      jobNo: row.jobNo || row.jobId || '',
      policePlate: row.policePlate || row.plateNumber || '',
      vin: row.vin || row.chassisNo || '',
      vehicleModel: row.vehicleModel || row.model || '',
      customerName: row.customerName || row.ownerName || '',
      customerPhone: row.customerPhone || row.phone || '',
      saUserId: row.saUserId || row.saId || '',
      insuranceId: row.insuranceId || null,
      vendorId: row.vendorId || null,
      repairLevel: row.repairLevel || 'LIGHT',
      priority: row.priority || 'NORMAL',
      currentStage: row.currentStage || row.stageCode || 'INTAKE',
      currentStatus: row.currentStatus || row.status || 'IN_PROGRESS',
      isStopped: row.isStopped === true || row.isStopped === 'TRUE' || row.currentStatus === 'ON_HOLD',
      stopReason: row.stopReason || null,
      entryDate: row.entryDate || row.createdAt || null,
      promisedDeliveryDate: row.promisedDeliveryDate || row.promisedDate || null,
      actualDeliveryDate: row.actualDeliveryDate || null,
      remarks: row.remarks || ''
    });
  }

  /**
   * Converts a JobEntity instance to a Spreadsheet persistent row object.
   * 
   * @param {Object} entity 
   * @returns {Object}
   */
  function entityToRow(entity) {
    if (!entity) return null;
    const dto = typeof entity.toDTO === 'function' ? entity.toDTO() : entity;

    return {
      jobId: dto.jobId,
      jobNo: dto.jobNo,
      policePlate: dto.policePlate,
      vin: dto.vin,
      vehicleModel: dto.vehicleModel,
      customerName: dto.customerName,
      customerPhone: dto.customerPhone,
      saUserId: dto.saUserId,
      insuranceId: dto.insuranceId,
      vendorId: dto.vendorId,
      repairLevel: dto.repairLevel,
      priority: dto.priority,
      currentStage: dto.currentStage,
      currentStatus: dto.currentStatus,
      isStopped: dto.isStopped,
      stopReason: dto.stopReason,
      entryDate: dto.entryDate,
      promisedDeliveryDate: dto.promisedDeliveryDate,
      actualDeliveryDate: dto.actualDeliveryDate,
      isSlaBreached: dto.isSlaBreached,
      remarks: dto.remarks,
      updatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };
  }

  /**
   * Converts a JobCreateRequest DTO to a JobEntity instance.
   * 
   * @param {Object} requestDTO 
   * @returns {Object} JobEntity
   */
  function requestToEntity(requestDTO) {
    if (!requestDTO) return null;
    if (typeof JobEntity === 'undefined') throw new Error('JobEntity required');

    const timestamp = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
    const generatedJobId = 'WO-' + timestamp.substring(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);

    return JobEntity.create({
      jobId: generatedJobId,
      jobNo: generatedJobId,
      policePlate: requestDTO.policePlate,
      vin: requestDTO.vin,
      vehicleModel: requestDTO.vehicleModel,
      customerName: requestDTO.customerName,
      customerPhone: requestDTO.customerPhone,
      saUserId: requestDTO.saUserId,
      insuranceId: requestDTO.insuranceId,
      vendorId: requestDTO.vendorId,
      repairLevel: requestDTO.repairLevel,
      priority: requestDTO.priority,
      currentStage: requestDTO.initialStage || 'INTAKE',
      currentStatus: 'IN_PROGRESS',
      isStopped: false,
      entryDate: timestamp,
      promisedDeliveryDate: requestDTO.promisedDeliveryDate,
      remarks: requestDTO.remarks
    });
  }

  /**
   * Maps JobEntity to JobResponse DTO.
   */
  function entityToResponse(entity) {
    if (typeof JobResponse === 'undefined') throw new Error('JobResponse DTO required');
    return JobResponse.create(entity);
  }

  return {
    rowToEntity: rowToEntity,
    entityToRow: entityToRow,
    requestToEntity: requestToEntity,
    entityToResponse: entityToResponse
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobMapper;
}
