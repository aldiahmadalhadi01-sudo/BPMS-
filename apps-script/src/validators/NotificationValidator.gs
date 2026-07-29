/**
 * Body & Paint Management System (BPMS) - Notification Validator
 * 
 * Validates input parameters and payloads for notification creation, email dispatch,
 * SLA warnings, waiting part alerts, QC/Delivery events, and scheduler configuration.
 * 
 * @module NotificationValidator
 */

const NotificationValidator = (function () {
  'use strict';

  /**
   * Helper email regex.
   * @private
   */
  function isValidEmail(email) {
    if (!email || typeof email !== 'string') return false;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email.trim());
  }

  /**
   * Validates generic send notification payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>} List of error objects [{ field, message }]
   */
  function validateSendNotification(payload) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      errors.push({ field: 'payload', message: 'Payload must be a non-empty object' });
      return errors;
    }

    if (!payload.recipient || String(payload.recipient).trim() === '') {
      errors.push({ field: 'recipient', message: 'Recipient (email or userId) is required' });
    } else if (payload.channel === 'EMAIL' && !isValidEmail(payload.recipient)) {
      errors.push({ field: 'recipient', message: 'Recipient must be a valid email address' });
    }

    if (!payload.subject || String(payload.subject).trim() === '') {
      errors.push({ field: 'subject', message: 'Notification subject is required' });
    }

    if (!payload.message && !payload.body) {
      errors.push({ field: 'message', message: 'Notification message or body content is required' });
    }

    if (payload.type) {
      const validTypes = ['EMAIL', 'REMINDER', 'SLA_WARNING', 'WAITING_PART', 'QC_READY', 'DELIVERY_READY', 'AUDIT', 'GENERAL'];
      if (validTypes.indexOf(String(payload.type).toUpperCase()) === -1) {
        errors.push({ field: 'type', message: `Invalid notification type. Must be one of: ${validTypes.join(', ')}` });
      }
    }

    return errors;
  }

  /**
   * Validates SLA Warning payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>}
   */
  function validateSlaWarning(payload) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      errors.push({ field: 'payload', message: 'Payload must be an object' });
      return errors;
    }

    if (!payload.jobId || String(payload.jobId).trim() === '') {
      errors.push({ field: 'jobId', message: 'Job ID (jobId) is required for SLA warning' });
    }

    return errors;
  }

  /**
   * Validates Waiting Part Reminder payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>}
   */
  function validateWaitingPart(payload) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      errors.push({ field: 'payload', message: 'Payload must be an object' });
      return errors;
    }

    if (!payload.jobId || String(payload.jobId).trim() === '') {
      errors.push({ field: 'jobId', message: 'Job ID (jobId) is required for waiting part reminder' });
    }

    return errors;
  }

  /**
   * Validates QC Ready Notification payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>}
   */
  function validateQcReady(payload) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      errors.push({ field: 'payload', message: 'Payload must be an object' });
      return errors;
    }

    if (!payload.jobId || String(payload.jobId).trim() === '') {
      errors.push({ field: 'jobId', message: 'Job ID (jobId) is required for QC ready alert' });
    }

    return errors;
  }

  /**
   * Validates Delivery Ready Notification payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>}
   */
  function validateDeliveryReady(payload) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      errors.push({ field: 'payload', message: 'Payload must be an object' });
      return errors;
    }

    if (!payload.jobId || String(payload.jobId).trim() === '') {
      errors.push({ field: 'jobId', message: 'Job ID (jobId) is required for delivery ready notification' });
    }

    return errors;
  }

  /**
   * Validates Audit Notification payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>}
   */
  function validateAuditNotification(payload) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      errors.push({ field: 'payload', message: 'Payload must be an object' });
      return errors;
    }

    if (!payload.actionName || String(payload.actionName).trim() === '') {
      errors.push({ field: 'actionName', message: 'Audit action name (actionName) is required' });
    }

    return errors;
  }

  /**
   * Validates Scheduler setup payload.
   * 
   * @param {Object} payload 
   * @returns {Array<Object>}
   */
  function validateSchedulerSetup(payload) {
    const errors = [];
    if (!payload) return errors;

    if (payload.atHour !== undefined && payload.atHour !== null) {
      const hour = Number(payload.atHour);
      if (isNaN(hour) || hour < 0 || hour > 23) {
        errors.push({ field: 'atHour', message: 'Scheduled hour (atHour) must be a integer between 0 and 23' });
      }
    }

    return errors;
  }

  return {
    validateSendNotification: validateSendNotification,
    validateSlaWarning: validateSlaWarning,
    validateWaitingPart: validateWaitingPart,
    validateQcReady: validateQcReady,
    validateDeliveryReady: validateDeliveryReady,
    validateAuditNotification: validateAuditNotification,
    validateSchedulerSetup: validateSchedulerSetup,
    isValidEmail: isValidEmail
  };
})();
