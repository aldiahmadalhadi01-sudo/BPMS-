/**
 * Body & Paint Management System (BPMS) - VendorPolicies
 * 
 * Domain policy rules governing sub-contractor vendor assignment and specialization checks.
 * 
 * @module VendorPolicies
 */

const VendorPolicies = (function () {
  'use strict';

  function canAssignToVendor(vendorEntity, requiredSpecialization) {
    if (!vendorEntity) return false;
    const dto = typeof vendorEntity.toDTO === 'function' ? vendorEntity.toDTO() : vendorEntity;
    if (!dto.isAvailable) return false;
    if (requiredSpecialization && Array.isArray(dto.specialization)) {
      return dto.specialization.includes(requiredSpecialization);
    }
    return true;
  }

  return {
    canAssignToVendor: canAssignToVendor
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VendorPolicies;
}
