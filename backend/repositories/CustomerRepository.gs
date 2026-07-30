/**
 * Body & Paint Management System (BPMS) - Customer Repository
 * 
 * Manages master customer profile records in MASTER_CUSTOMER sheet.
 * Supports individual and corporate customer profiles, tax IDs, and contact info.
 * Extends BaseRepository with domain-specific Customer operations.
 * 
 * @module CustomerRepository
 */

const CustomerRepository = (function () {
  'use strict';

  const sheetName = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.MASTER_CUSTOMER : 'MASTER_CUSTOMER';

  const customerRepo = BaseRepository.create(sheetName, 'customerId', {
    cacheTtlSeconds: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.CACHE_TTL.MASTER_DATA : 3600
  });

  /**
   * Finds customer by phone number.
   * 
   * @param {string} phone 
   * @returns {Object|null}
   */
  function findByPhone(phone) {
    if (!phone) return null;
    const cleanPhone = String(phone).replace(/\D/g, '');
    return customerRepo.findOne(c => {
      if (!c.phone) return false;
      return String(c.phone).replace(/\D/g, '') === cleanPhone;
    });
  }

  /**
   * Finds customer by email.
   * 
   * @param {string} email 
   * @returns {Object|null}
   */
  function findByEmail(email) {
    if (!email) return null;
    const cleanEmail = String(email).trim().toLowerCase();
    return customerRepo.findOne(c => {
      return c.email && String(c.email).trim().toLowerCase() === cleanEmail;
    });
  }

  /**
   * Finds customer by Tax ID / KTP / NPWP.
   * 
   * @param {string} taxId 
   * @returns {Object|null}
   */
  function findByTaxId(taxId) {
    if (!taxId) return null;
    const cleanTax = String(taxId).trim();
    return customerRepo.findOne(c => {
      return c.taxId && String(c.taxId).trim() === cleanTax;
    });
  }

  /**
   * Performs substring search across name, phone, email, taxId, or address.
   * 
   * @param {string} keyword 
   * @returns {Array<Object>}
   */
  function searchCustomers(keyword) {
    if (!keyword || typeof keyword !== 'string') return customerRepo.readAll();
    const term = keyword.trim().toLowerCase();

    return customerRepo.readAll().filter(c => {
      if (c.isDeleted === true) return false;
      const name = String(c.customerName || c.name || '').toLowerCase();
      const phone = String(c.phone || '').toLowerCase();
      const email = String(c.email || '').toLowerCase();
      const tax = String(c.taxId || '').toLowerCase();

      return name.includes(term) || phone.includes(term) || email.includes(term) || tax.includes(term);
    });
  }

  return {
    // Base method delegations
    sheetName: customerRepo.sheetName,
    primaryKey: customerRepo.primaryKey,
    readAll: customerRepo.readAll,
    findAll: customerRepo.findAll,
    findWhere: customerRepo.findWhere,
    findById: customerRepo.findById,
    findOne: customerRepo.findOne,
    exists: customerRepo.exists,
    insert: customerRepo.insert,
    save: customerRepo.save,
    update: customerRepo.update,
    upsert: customerRepo.upsert,
    remove: customerRepo.remove,
    delete: customerRepo.remove,
    batchInsert: customerRepo.batchInsert,
    batchUpdate: customerRepo.batchUpdate,
    batchDelete: customerRepo.batchDelete,
    count: customerRepo.count,
    clearCache: customerRepo.clearCache,

    // Custom Customer Domain Methods
    findByPhone: findByPhone,
    findByEmail: findByEmail,
    findByTaxId: findByTaxId,
    searchCustomers: searchCustomers
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CustomerRepository;
}
