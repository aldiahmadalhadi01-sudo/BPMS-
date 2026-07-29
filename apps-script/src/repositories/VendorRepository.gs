/**
 * Body & Paint Management System (BPMS) - Vendor Repository
 * 
 * Manages master vendor records in MASTER_VENDOR sheet including Insurance Partners,
 * Spare Part Suppliers, Sublet Work Partners, and Paint Material Vendors.
 * 
 * @module VendorRepository
 */

const VendorRepository = (function () {
  'use strict';

  // Instantiate Base Repository for MASTER_VENDOR
  const vendorRepo = BaseRepository.create(Config.SHEETS.MASTER_VENDOR, 'vendorId');

  /**
   * Finds a master vendor record by unique vendor code (e.g. 'INS-GARD-001').
   * 
   * @param {string} vendorCode - Unique code.
   * @returns {Object|null} Matching vendor record or null.
   */
  function findByCode(vendorCode) {
    if (!vendorCode) return null;
    const cleanCode = String(vendorCode).trim().toUpperCase();
    return vendorRepo.findOne(vendor => {
      return vendor.vendorCode && String(vendor.vendorCode).trim().toUpperCase() === cleanCode;
    });
  }

  /**
   * Retrieves vendors categorized by specific vendor type.
   * Allowed types: 'INSURANCE', 'PARTS_SUPPLIER', 'SUBLET_WORKSHOP', 'PAINT_SUPPLIER', 'OTHER'.
   * 
   * @param {string} vendorType - Category string.
   * @returns {Array<Object>} List of vendors.
   */
  function findByType(vendorType) {
    if (!vendorType) return [];
    const cleanType = String(vendorType).trim().toUpperCase();
    return vendorRepo.readAll().filter(vendor => {
      if (vendor.isDeleted === true || vendor.status === 'INACTIVE') return false;
      return vendor.vendorType && String(vendor.vendorType).trim().toUpperCase() === cleanType;
    });
  }

  /**
   * Retrieves all active, non-deleted vendor partners.
   * 
   * @returns {Array<Object>}
   */
  function findActiveVendors() {
    return vendorRepo.readAll().filter(vendor => {
      return vendor.isDeleted !== true && vendor.status !== 'INACTIVE';
    });
  }

  /**
   * Performs substring/keyword search across vendor name, code, contact person, or phone.
   * 
   * @param {string} keyword - Search term.
   * @returns {Array<Object>} List of matching active vendors.
   */
  function searchVendors(keyword) {
    if (!keyword || typeof keyword !== 'string') return findActiveVendors();
    const term = keyword.trim().toLowerCase();
    
    return findActiveVendors().filter(vendor => {
      const name = String(vendor.vendorName || '').toLowerCase();
      const code = String(vendor.vendorCode || '').toLowerCase();
      const contact = String(vendor.contactPerson || '').toLowerCase();
      const phone = String(vendor.phone || '').toLowerCase();
      const email = String(vendor.email || '').toLowerCase();

      return name.includes(term) || code.includes(term) || contact.includes(term) || phone.includes(term) || email.includes(term);
    });
  }

  return {
    // Base method delegations
    findAll: vendorRepo.findAll,
    findById: vendorRepo.findById,
    findOne: vendorRepo.findOne,
    save: vendorRepo.save,
    update: vendorRepo.update,
    remove: vendorRepo.remove,
    count: vendorRepo.count,
    clearCache: vendorRepo.clearCache,

    // Custom Vendor Domain Methods
    findByCode: findByCode,
    findByType: findByType,
    findActiveVendors: findActiveVendors,
    searchVendors: searchVendors
  };
})();
