/**
 * Body & Paint Management System (BPMS) - Vehicle & Customer Repository
 * 
 * Manages vehicle records (MASTER_VEHICLE) and associated customer records
 * (MASTER_CUSTOMER), enabling plate lookup, VIN search, and owner linking.
 * Extends BaseRepository with domain-specific Vehicle operations.
 * 
 * @module VehicleRepository
 */

const VehicleRepository = (function () {
  'use strict';

  const vehicleSheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.MASTER_VEHICLE : 'MASTER_VEHICLE';
  const customerSheet = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.MASTER_CUSTOMER : 'MASTER_CUSTOMER';

  const vehicleRepo = BaseRepository.create(vehicleSheet, 'vehicleId', {
    cacheTtlSeconds: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.CACHE_TTL.MASTER_DATA : 3600
  });

  const customerRepo = BaseRepository.create(customerSheet, 'customerId', {
    cacheTtlSeconds: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.CACHE_TTL.MASTER_DATA : 3600
  });

  /**
   * Normalizes license plate string by removing spaces and dashes.
   * e.g., "B 1234 ABC" -> "B1234ABC"
   * @private
   */
  function normalizePlate(plate) {
    if (!plate || typeof plate !== 'string') return '';
    return plate.replace(/[\s-]/g, '').toUpperCase();
  }

  /**
   * Finds a vehicle record by Police License Plate number (Indonesian format e.g. 'B 1234 XYZ').
   * 
   * @param {string} policePlate - License plate string.
   * @returns {Object|null} Matching vehicle record or null.
   */
  function findByPlateNumber(policePlate) {
    if (!policePlate) return null;
    const cleanPlate = normalizePlate(policePlate);
    if (!cleanPlate) return null;

    return vehicleRepo.findOne(v => {
      const vPlate = normalizePlate(v.policePlate || v.plateNumber || v.plate);
      return vPlate === cleanPlate;
    });
  }

  /**
   * Finds a vehicle record by 17-character Vehicle Identification Number (VIN / Frame Number).
   * 
   * @param {string} vin - Vehicle Identification Number string.
   * @returns {Object|null} Matching vehicle or null.
   */
  function findByVin(vin) {
    if (!vin || typeof vin !== 'string') return null;
    const cleanVin = vin.trim().toUpperCase();

    return vehicleRepo.findOne(v => {
      const vVin = String(v.vin || v.frameNo || v.chassisNo || '').trim().toUpperCase();
      return vVin === cleanVin;
    });
  }

  /**
   * Retrieves all registered vehicles belonging to a specific customer ID.
   * 
   * @param {string} customerId - Target Customer ID.
   * @returns {Array<Object>} List of owned vehicles.
   */
  function findByCustomerId(customerId) {
    if (!customerId) return [];
    return vehicleRepo.readAll().filter(v => {
      return v.customerId == customerId && v.isDeleted !== true;
    });
  }

  /**
   * Upserts a vehicle record: Searches by plate or VIN first. Updates if found, creates if new.
   * 
   * @param {Object} vehicleData - Vehicle DTO payload.
   * @returns {Object} Saved vehicle object.
   */
  function upsertVehicle(vehicleData) {
    if (!vehicleData) throw new Error('[VehicleRepository] Vehicle data is required');
    const data = typeof Utils !== 'undefined' && Utils.deepClone ? Utils.deepClone(vehicleData) : Object.assign({}, vehicleData);

    let existing = null;
    if (data.policePlate || data.plateNumber) {
      existing = findByPlateNumber(data.policePlate || data.plateNumber);
    }
    if (!existing && data.vin) {
      existing = findByVin(data.vin);
    }

    if (existing) {
      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[VehicleRepository] Vehicle found for update: '${existing.vehicleId}'`);
      }
      return vehicleRepo.update(existing.vehicleId, data);
    } else {
      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[VehicleRepository] Creating new vehicle record for plate '${data.policePlate}'`);
      }
      data.status = data.status || 'ACTIVE';
      return vehicleRepo.save(data);
    }
  }

  /**
   * Retrieves customer details by Customer ID.
   * 
   * @param {string} customerId 
   * @returns {Object|null}
   */
  function findCustomerById(customerId) {
    return customerRepo.findById(customerId);
  }

  /**
   * Finds customer by phone number or email address.
   * 
   * @param {string} phoneOrEmail 
   * @returns {Object|null}
   */
  function findCustomerByContact(phoneOrEmail) {
    if (!phoneOrEmail) return null;
    const term = String(phoneOrEmail).trim().toLowerCase();
    return customerRepo.findOne(c => {
      const p = String(c.phone || '').trim().toLowerCase();
      const e = String(c.email || '').trim().toLowerCase();
      return p === term || e === term;
    });
  }

  /**
   * Creates or updates customer master record.
   * 
   * @param {Object} customerData 
   * @returns {Object} Saved customer entity.
   */
  function saveCustomer(customerData) {
    if (!customerData) throw new Error('[VehicleRepository] Customer data required');
    const data = typeof Utils !== 'undefined' && Utils.deepClone ? Utils.deepClone(customerData) : Object.assign({}, customerData);

    if (data.customerId) {
      const updated = customerRepo.update(data.customerId, data);
      if (updated) return updated;
    }

    // Try finding by contact phone
    if (data.phone) {
      const existing = findCustomerByContact(data.phone);
      if (existing) {
        return customerRepo.update(existing.customerId, data);
      }
    }

    return customerRepo.save(data);
  }

  return {
    // Base method delegations
    sheetName: vehicleRepo.sheetName,
    primaryKey: vehicleRepo.primaryKey,
    readAll: vehicleRepo.readAll,
    findAll: vehicleRepo.findAll,
    findWhere: vehicleRepo.findWhere,
    findById: vehicleRepo.findById,
    findOne: vehicleRepo.findOne,
    exists: vehicleRepo.exists,
    insert: vehicleRepo.insert,
    save: vehicleRepo.save,
    update: vehicleRepo.update,
    upsert: vehicleRepo.upsert,
    remove: vehicleRepo.remove,
    delete: vehicleRepo.remove,
    batchInsert: vehicleRepo.batchInsert,
    batchUpdate: vehicleRepo.batchUpdate,
    batchDelete: vehicleRepo.batchDelete,
    count: vehicleRepo.count,
    clearCache: vehicleRepo.clearCache,

    // Custom Vehicle & Customer Domain Methods
    findByPlateNumber: findByPlateNumber,
    findByVin: findByVin,
    findByCustomerId: findByCustomerId,
    upsertVehicle: upsertVehicle,
    findCustomerById: findCustomerById,
    findCustomerByContact: findCustomerByContact,
    saveCustomer: saveCustomer
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VehicleRepository;
}
