/**
 * Body & Paint Management System (BPMS) - VehicleDomainService
 * 
 * Domain Service managing Vehicle Master lookup, registration, and owner bindings.
 * 
 * @module VehicleDomainService
 */

const VehicleDomainService = (function () {
  'use strict';

  function getRepository() {
    if (typeof VehicleRepository !== 'undefined') return VehicleRepository;
    if (typeof BaseRepository !== 'undefined') {
      const sheetName = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.VEHICLES || 'VEHICLES' : 'VEHICLES';
      return BaseRepository.create(sheetName, 'vehicleId');
    }
    throw new Error('[VehicleDomainService] Neither VehicleRepository nor BaseRepository is available');
  }

  function getByPlate(policePlate) {
    if (!policePlate) return null;
    const repo = getRepository();
    const row = typeof repo.findByPlate === 'function' ? repo.findByPlate(policePlate) : repo.findOne({ policePlate: policePlate });
    if (!row) return null;

    const entity = VehicleMapper.rowToEntity(row);
    return VehicleMapper.entityToResponse(entity);
  }

  function registerOrUpdateVehicle(raw) {
    if (!raw) return null;
    const repo = getRepository();

    const plate = String(raw.policePlate || raw.plateNumber || '').replace(/\s+/g, '').toUpperCase();
    let existingRow = typeof repo.findByPlate === 'function' ? repo.findByPlate(plate) : repo.findOne({ policePlate: plate });

    let vehicleEntity;
    if (existingRow) {
      vehicleEntity = VehicleMapper.rowToEntity(existingRow);
      vehicleEntity.recordVisit();
    } else {
      const timestamp = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
      const generatedId = 'VEH-' + timestamp.substring(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);

      vehicleEntity = VehicleEntity.create({
        vehicleId: generatedId,
        policePlate: plate,
        vin: raw.vin || raw.chassisNo || '',
        brand: raw.brand || raw.make || 'TOYOTA',
        model: raw.model || raw.vehicleModel || '',
        color: raw.color || '',
        year: raw.year || null,
        customerId: raw.customerId || null,
        customerName: raw.customerName || '',
        totalVisitCount: 1
      });
    }

    const rowToSave = VehicleMapper.entityToRow(vehicleEntity);
    if (typeof repo.saveVehicle === 'function') {
      repo.saveVehicle(rowToSave);
    } else {
      repo.save(rowToSave);
    }

    const responseDTO = VehicleMapper.entityToResponse(vehicleEntity);

    if (typeof VehicleEvents !== 'undefined' && typeof EventDispatcher !== 'undefined') {
      const evt = existingRow
        ? VehicleEvents.createVehicleUpdatedEvent(responseDTO, raw.actorId)
        : VehicleEvents.createVehicleRegisteredEvent(responseDTO, raw.actorId);
      EventDispatcher.dispatchEvent(evt);
    }

    return responseDTO;
  }

  return {
    getByPlate: getByPlate,
    registerOrUpdateVehicle: registerOrUpdateVehicle
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VehicleDomainService;
}
