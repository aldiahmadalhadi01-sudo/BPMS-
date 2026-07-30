/**
 * Body & Paint Management System (BPMS) - Repository Factory
 * 
 * Factory registry for instantiating, managing, and resolving repository singletons.
 * Supports dependency injection into Service and Controller layers.
 * 
 * @module RepositoryFactory
 */

const RepositoryFactory = (function () {
  'use strict';

  /**
   * Internal cache map for repository instance singletons.
   * @type {Object<string, Object>}
   */
  const registry = {};

  /**
   * Resolves or instantiates a repository by sheet name and primary key field.
   * 
   * @param {string} sheetName - Target worksheet tab.
   * @param {string} [idField="id"] - Primary key column.
   * @param {Object} [options] - Repository creation options.
   * @returns {Object} Repository instance.
   */
  function getRepository(sheetName, idField, options) {
    if (!sheetName) throw new Error('[RepositoryFactory] sheetName parameter is required');

    if (!registry[sheetName]) {
      const idKey = idField || 'id';
      registry[sheetName] = BaseRepository.create(sheetName, idKey, options);
    }

    return registry[sheetName];
  }

  /**
   * Resolves repository handle dynamically by sheet name.
   * 
   * @param {string} sheetName 
   * @returns {Object|null}
   */
  function getBySheetName(sheetName) {
    if (!sheetName) return null;
    if (registry[sheetName]) return registry[sheetName];

    // Infer primary key column name based on sheet
    let idField = 'id';
    if (typeof Config !== 'undefined' && Config.SHEETS) {
      if (sheetName === Config.SHEETS.JOB_HEADER) idField = 'jobId';
      else if (sheetName === Config.SHEETS.MASTER_USER) idField = 'userId';
      else if (sheetName === Config.SHEETS.MASTER_VENDOR) idField = 'vendorId';
      else if (sheetName === Config.SHEETS.MASTER_VEHICLE) idField = 'vehicleId';
      else if (sheetName === Config.SHEETS.MASTER_CUSTOMER) idField = 'customerId';
      else if (sheetName === Config.SHEETS.JOB_PROCESS) idField = 'jobProcessId';
      else if (sheetName === Config.SHEETS.JOB_QC) idField = 'qcId';
      else if (sheetName === Config.SHEETS.DELIVERY) idField = 'deliveryId';
      else if (sheetName === Config.SHEETS.SYSTEM_AUDIT_LOG) idField = 'auditId';
    }

    return getRepository(sheetName, idField);
  }

  /**
   * Returns UserRepository singleton.
   */
  function getUserRepository() {
    if (typeof UserRepository !== 'undefined') return UserRepository;
    const sheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.MASTER_USER : 'MASTER_USER';
    return getRepository(sheet, 'userId');
  }

  /**
   * Returns VendorRepository singleton.
   */
  function getVendorRepository() {
    if (typeof VendorRepository !== 'undefined') return VendorRepository;
    const sheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.MASTER_VENDOR : 'MASTER_VENDOR';
    return getRepository(sheet, 'vendorId');
  }

  /**
   * Returns VehicleRepository singleton.
   */
  function getVehicleRepository() {
    if (typeof VehicleRepository !== 'undefined') return VehicleRepository;
    const sheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.MASTER_VEHICLE : 'MASTER_VEHICLE';
    return getRepository(sheet, 'vehicleId');
  }

  /**
   * Returns JobRepository singleton.
   */
  function getJobRepository() {
    if (typeof JobRepository !== 'undefined') return JobRepository;
    const sheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.JOB_HEADER : 'JOB_HEADER';
    return getRepository(sheet, 'jobId');
  }

  /**
   * Returns AuditRepository singleton.
   */
  function getAuditRepository() {
    if (typeof AuditRepository !== 'undefined') return AuditRepository;
    const sheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.SYSTEM_AUDIT_LOG : 'SYSTEM_AUDIT_LOG';
    return getRepository(sheet, 'auditId');
  }

  /**
   * Clears internal repository instance registry cache.
   */
  function clearRegistry() {
    Object.keys(registry).forEach(key => delete registry[key]);
  }

  return {
    getRepository: getRepository,
    getBySheetName: getBySheetName,
    getUserRepository: getUserRepository,
    getVendorRepository: getVendorRepository,
    getVehicleRepository: getVehicleRepository,
    getJobRepository: getJobRepository,
    getAuditRepository: getAuditRepository,
    clearRegistry: clearRegistry
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = RepositoryFactory;
}
