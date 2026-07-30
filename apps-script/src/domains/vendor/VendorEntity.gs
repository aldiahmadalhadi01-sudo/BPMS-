/**
 * Body & Paint Management System (BPMS) - VendorEntity
 * 
 * Domain Entity encapsulating Sub-contractor vendor capacity, active work count, and ratings.
 * 
 * @module VendorEntity
 */

const VendorEntity = (function () {
  'use strict';

  function create(props) {
    const data = props || {};

    let vendorId = data.vendorId || data.id || '';
    let vendorCode = data.vendorCode || '';
    let vendorName = String(data.vendorName || data.name || '').trim();
    let vendorType = String(data.vendorType || 'SUB_CONTRACTOR').toUpperCase();
    let contactPerson = String(data.contactPerson || '').trim();
    let phone = String(data.phone || '').trim();
    let email = String(data.email || '').trim().toLowerCase();
    let dailyCapacity = Number(data.dailyCapacity || 5);
    let activeJobsCount = Number(data.activeJobsCount || 0);
    let rating = Number(data.rating || 5.0);
    let isAvailable = Boolean(data.isAvailable !== false);
    let specialization = Array.isArray(data.specialization) ? data.specialization : ['PAINTING'];

    function isCapacityFull() {
      return activeJobsCount >= dailyCapacity;
    }

    function assignJob() {
      if (isCapacityFull()) {
        throw new Error(`[VendorEntity] Vendor '${vendorName}' (${vendorId}) has reached max capacity (${dailyCapacity})`);
      }
      activeJobsCount++;
    }

    function releaseJob() {
      if (activeJobsCount > 0) activeJobsCount--;
    }

    function toDTO() {
      return {
        vendorId: vendorId,
        vendorCode: vendorCode,
        vendorName: vendorName,
        vendorType: vendorType,
        contactPerson: contactPerson,
        phone: phone,
        email: email,
        dailyCapacity: dailyCapacity,
        activeJobsCount: activeJobsCount,
        rating: rating,
        isAvailable: isAvailable && !isCapacityFull(),
        specialization: specialization
      };
    }

    return {
      getVendorId: () => vendorId,
      getVendorName: () => vendorName,
      isCapacityFull: isCapacityFull,
      assignJob: assignJob,
      releaseJob: releaseJob,
      toDTO: toDTO
    };
  }

  return {
    create: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VendorEntity;
}
