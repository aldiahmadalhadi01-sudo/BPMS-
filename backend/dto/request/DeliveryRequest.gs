/**
 * Body & Paint Management System (BPMS) - DeliveryRequest DTO
 * 
 * Immutable Request DTO for recording final vehicle hand-over / delivery.
 * 
 * @module DeliveryRequest
 */

const DeliveryRequest = (function () {
  'use strict';

  function create(raw) {
    const data = raw || {};
    const errors = [];

    if (!data.jobId) errors.push('jobId is required');

    if (errors.length > 0) {
      const err = new Error(`[DeliveryRequest] Validation Failed: ${errors.join('; ')}`);
      err.validationErrors = errors;
      throw err;
    }

    const instance = {
      jobId: String(data.jobId).trim(),
      recipientName: String(data.recipientName || data.customerName || '').trim(),
      recipientPhone: String(data.recipientPhone || '').trim(),
      deliveredBy: String(data.deliveredBy || data.saUserId || 'SYSTEM').trim(),
      satisfactionRating: Number(data.satisfactionRating || 5),
      remarks: String(data.remarks || '').trim()
    };

    return Object.freeze(instance);
  }

  return {
    create: create,
    fromRaw: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DeliveryRequest;
}
