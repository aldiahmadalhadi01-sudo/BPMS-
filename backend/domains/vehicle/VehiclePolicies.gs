/**
 * Body & Paint Management System (BPMS) - VehiclePolicies
 * 
 * Policy rules for Vehicle plate format and VIN structure checks.
 * 
 * @module VehiclePolicies
 */

const VehiclePolicies = (function () {
  'use strict';

  function isValidIndonesianPlate(plateStr) {
    if (!plateStr) return false;
    const sanitized = String(plateStr).replace(/\s+/g, '').toUpperCase();
    return /^[A-Z]{1,2}\d{1,4}[A-Z]{1,3}$/.test(sanitized);
  }

  function isValidVin(vinStr) {
    if (!vinStr) return true; // VIN is optional
    const sanitized = String(vinStr).trim().toUpperCase();
    return sanitized.length >= 10 && sanitized.length <= 17;
  }

  return {
    isValidIndonesianPlate: isValidIndonesianPlate,
    isValidVin: isValidVin
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = VehiclePolicies;
}
