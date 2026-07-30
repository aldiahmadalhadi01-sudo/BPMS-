/**
 * Body & Paint Management System (BPMS) - CustomerPolicies
 * 
 * Domain policy rules for Indonesian phone and email validation.
 * 
 * @module CustomerPolicies
 */

const CustomerPolicies = (function () {
  'use strict';

  function isValidIndonesianPhone(phoneStr) {
    if (!phoneStr) return false;
    const sanitized = String(phoneStr).replace(/[\s-]/g, '');
    return /^(?:\+62|62|0)8[1-9][0-9]{7,11}$/.test(sanitized);
  }

  function isValidEmail(emailStr) {
    if (!emailStr) return true; // Email optional
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(emailStr).trim().toLowerCase());
  }

  return {
    isValidIndonesianPhone: isValidIndonesianPhone,
    isValidEmail: isValidEmail
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CustomerPolicies;
}
