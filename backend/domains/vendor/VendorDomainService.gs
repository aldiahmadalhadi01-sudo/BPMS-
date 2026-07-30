/**
 * Body & Paint Management System (BPMS) - VendorDomainService
 * 
 * Domain Service managing vendor CRUD, availability checking, and work order assignment.
 * 
 * @module VendorDomainService
 */

const VendorDomainService = (function () {
  'use strict';

  function getRepository() {
    if (typeof BaseRepository !== 'undefined') {
      const sheetName = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.VENDORS || 'VENDORS' : 'VENDORS';
      return BaseRepository.create(sheetName, 'vendorId');
    }
    throw new Error('[VendorDomainService] BaseRepository is required');
  }

  function createVendor(raw) {
    if (typeof VendorCreateRequest === 'undefined') throw new Error('VendorCreateRequest required');
    const req = VendorCreateRequest.create(raw);

    const repo = getRepository();
    const timestamp = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
    const generatedId = 'VND-' + timestamp.substring(0, 10).replace(/-/g, '') + '-' + Math.floor(100 + Math.random() * 900);

    const entity = VendorEntity.create({
      vendorId: generatedId,
      vendorCode: req.vendorCode || ('VND-' + Math.floor(100 + Math.random() * 900)),
      vendorName: req.vendorName,
      vendorType: req.vendorType,
      contactPerson: req.contactPerson,
      phone: req.phone,
      email: req.email,
      address: req.address,
      dailyCapacity: req.dailyCapacity,
      activeJobsCount: 0,
      rating: 5.0,
      isAvailable: true,
      specialization: req.specialization
    });

    const row = VendorMapper.entityToRow(entity);
    repo.save(row);

    const responseDTO = VendorMapper.entityToResponse(entity);

    if (typeof VendorEvents !== 'undefined' && typeof EventDispatcher !== 'undefined') {
      const evt = VendorEvents.createVendorCreatedEvent(responseDTO, raw.actorId);
      EventDispatcher.dispatchEvent(evt);
    }

    return responseDTO;
  }

  function getAvailableVendors() {
    const repo = getRepository();
    const rows = repo.findAll ? repo.findAll() : [];
    const entities = rows.map(VendorMapper.rowToEntity).filter(Boolean);
    const available = entities.filter(e => !e.isCapacityFull());

    return available.map(VendorMapper.entityToResponse);
  }

  function assignJobToVendor(vendorId, jobId, actorId) {
    if (!vendorId || !jobId) throw new Error('[VendorDomainService] vendorId and jobId required');
    const repo = getRepository();
    const row = repo.findById(vendorId);
    if (!row) throw new Error(`[VendorDomainService] Vendor '${vendorId}' not found`);

    const entity = VendorMapper.rowToEntity(row);
    entity.assignJob();

    const updatedRow = VendorMapper.entityToRow(entity);
    repo.save(updatedRow);

    const responseDTO = VendorMapper.entityToResponse(entity);

    if (typeof VendorEvents !== 'undefined' && typeof EventDispatcher !== 'undefined') {
      const evt = VendorEvents.createVendorAssignedEvent(vendorId, jobId, actorId);
      EventDispatcher.dispatchEvent(evt);
    }

    return responseDTO;
  }

  return {
    createVendor: createVendor,
    getAvailableVendors: getAvailableVendors,
    assignJobToVendor: assignJobToVendor
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VendorDomainService;
}
