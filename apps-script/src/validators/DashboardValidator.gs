/**
 * Body & Paint Management System (BPMS) - Dashboard Validator
 * 
 * Validates request payload query parameters for dashboard, KPI, analytics,
 * and chart requests.
 * 
 * @module DashboardValidator
 */

const DashboardValidator = (function () {
  'use strict';

  const ALLOWED_PERIODS = ['DAILY', 'WEEKLY', 'MONTHLY', 'YTD', 'CUSTOM', 'ALL'];

  /**
   * Validates date string format (YYYY-MM-DD or ISO string).
   * @private
   * @param {string} dateStr 
   * @returns {boolean}
   */
  function isValidDate(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr);
    return !isNaN(d.getTime());
  }

  /**
   * Validates input filter parameters for dashboard queries.
   * 
   * @param {Object} [filters] - { startDate, endDate, period, stageCode, vendorId, branchId }
   * @returns {Array<Object>} List of validation error objects (empty if valid).
   */
  function validateQuery(filters) {
    const errors = [];
    if (!filters) return errors;

    // Validate period
    if (filters.period) {
      const periodUpper = String(filters.period).toUpperCase();
      if (!ALLOWED_PERIODS.includes(periodUpper)) {
        errors.push({
          field: 'period',
          message: `Invalid period '${filters.period}'. Allowed values: ${ALLOWED_PERIODS.join(', ')}`,
          code: Config.ERROR_CODES.VALIDATION_ERROR
        });
      }
    }

    // Validate startDate
    if (filters.startDate) {
      if (!isValidDate(filters.startDate)) {
        errors.push({
          field: 'startDate',
          message: `Invalid startDate format '${filters.startDate}'. Must be valid YYYY-MM-DD or ISO string.`,
          code: Config.ERROR_CODES.VALIDATION_ERROR
        });
      }
    }

    // Validate endDate
    if (filters.endDate) {
      if (!isValidDate(filters.endDate)) {
        errors.push({
          field: 'endDate',
          message: `Invalid endDate format '${filters.endDate}'. Must be valid YYYY-MM-DD or ISO string.`,
          code: Config.ERROR_CODES.VALIDATION_ERROR
        });
      }
    }

    // Validate date range chronology
    if (filters.startDate && filters.endDate && isValidDate(filters.startDate) && isValidDate(filters.endDate)) {
      const start = new Date(filters.startDate);
      const end = new Date(filters.endDate);
      if (start > end) {
        errors.push({
          field: 'dateRange',
          message: `startDate (${filters.startDate}) cannot be after endDate (${filters.endDate}).`,
          code: Config.ERROR_CODES.VALIDATION_ERROR
        });
      }
    }

    // Validate stageCode if supplied
    if (filters.stageCode) {
      const stageUpper = String(filters.stageCode).toUpperCase();
      if (typeof JPCBStatus !== 'undefined' && JPCBStatus.STAGES) {
        const validStages = Object.values(JPCBStatus.STAGES);
        if (!validStages.includes(stageUpper)) {
          errors.push({
            field: 'stageCode',
            message: `Invalid stageCode '${filters.stageCode}'. Must be one of: ${validStages.join(', ')}`,
            code: Config.ERROR_CODES.VALIDATION_ERROR
          });
        }
      }
    }

    return errors;
  }

  return {
    validateQuery: validateQuery
  };
})();
