/**
 * Body & Paint Management System (BPMS) - CustomerDomainService
 * 
 * Domain Service managing Customer profile creation, lookup, and updates.
 * 
 * @module CustomerDomainService
 */

const CustomerDomainService = (function () {
  'use strict';

  function getRepository() {
    if (typeof BaseRepository !== 'undefined') {
      const sheetName = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.CUSTOMERS || 'CUSTOMERS' : 'CUSTOMERS';
      return BaseRepository.create(sheetName, 'customerId');
    }
    throw new Error('[CustomerDomainService] BaseRepository is required');
  }

  function createCustomer(raw) {
    if (typeof CustomerCreateRequest === 'undefined') throw new Error('CustomerCreateRequest required');
    const req = CustomerCreateRequest.create(raw);

    const repo = getRepository();
    const timestamp = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
    const generatedId = 'CST-' + timestamp.substring(0, 10).replace(/-/g, '') + '-' + Math.floor(100 + Math.random() * 900);

    const entity = CustomerEntity.create({
      customerId: generatedId,
      name: req.name,
      phone: req.phone,
      email: req.email,
      customerType: req.customerType,
      identityNumber: req.identityNumber,
      address: req.address,
      city: req.city,
      totalJobs: 0
    });

    const row = CustomerMapper.entityToRow(entity);
    repo.save(row);

    const responseDTO = CustomerMapper.entityToResponse(entity);

    if (typeof CustomerEvents !== 'undefined' && typeof EventDispatcher !== 'undefined') {
      const evt = CustomerEvents.createCustomerCreatedEvent(responseDTO, raw.actorId);
      EventDispatcher.dispatchEvent(evt);
    }

    return responseDTO;
  }

  function getByPhone(phone) {
    if (!phone) return null;
    const repo = getRepository();
    const row = repo.findOne ? repo.findOne({ phone: phone }) : null;
    if (!row) return null;

    const entity = CustomerMapper.rowToEntity(row);
    return CustomerMapper.entityToResponse(entity);
  }

  return {
    createCustomer: createCustomer,
    getByPhone: getByPhone
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CustomerDomainService;
}
