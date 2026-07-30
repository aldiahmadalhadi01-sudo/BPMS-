/**
 * Body & Paint Management System (BPMS) - CustomerEntity
 * 
 * Domain Entity encapsulating Customer master profile and history.
 * 
 * @module CustomerEntity
 */

const CustomerEntity = (function () {
  'use strict';

  function create(props) {
    const data = props || {};

    let customerId = data.customerId || data.id || '';
    let name = String(data.name || data.customerName || '').trim();
    let phone = String(data.phone || '').trim();
    let email = String(data.email || '').trim().toLowerCase();
    let customerType = String(data.customerType || 'INDIVIDUAL').toUpperCase();
    let identityNumber = String(data.identityNumber || data.nik || '').trim();
    let address = String(data.address || '').trim();
    let city = String(data.city || '').trim();
    let totalJobs = Number(data.totalJobs || 0);

    function recordJobOrder() {
      totalJobs++;
    }

    function toDTO() {
      return {
        customerId: customerId,
        name: name,
        phone: phone,
        email: email,
        customerType: customerType,
        identityNumber: identityNumber,
        address: address,
        city: city,
        totalJobs: totalJobs
      };
    }

    return {
      getCustomerId: () => customerId,
      getName: () => name,
      recordJobOrder: recordJobOrder,
      toDTO: toDTO
    };
  }

  return {
    create: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CustomerEntity;
}
