/**
 * Body & Paint Management System (BPMS) - Report Validator
 * 
 * Validates request parameters and payload filters for Production, Vendor, QC,
 * Daily, Monthly, and Summary Reports, as well as Export operations (PDF, Excel, CSV).
 * 
 * @module ReportValidator
 */

const ReportValidator = (function () {
  'use strict';

  /**
   * Validates if a string is a valid ISO date or YYYY-MM-DD.
   * @private
   */
  function isValidDate(dateStr) {
    if (!dateStr) return true; // Optional date check
    const d = new Date(dateStr);
    return !isNaN(d.getTime());
  }

  /**
   * Validates general date range filters for report generation.
   * 
   * @param {Object} filters - { startDate, endDate, stage, vendorId, inspectorId }
   * @returns {Array<Object>} List of validation errors [{ field, message }]
   */
  function validateReportFilters(filters) {
    const errors = [];
    if (!filters || typeof filters !== 'object') {
      return errors;
    }

    if (filters.startDate && !isValidDate(filters.startDate)) {
      errors.push({ field: 'startDate', message: `Invalid startDate format: '${filters.startDate}'` });
    }

    if (filters.endDate && !isValidDate(filters.endDate)) {
      errors.push({ field: 'endDate', message: `Invalid endDate format: '${filters.endDate}'` });
    }

    if (filters.startDate && filters.endDate && isValidDate(filters.startDate) && isValidDate(filters.endDate)) {
      const start = new Date(filters.startDate);
      const end = new Date(filters.endDate);
      if (start > end) {
        errors.push({ field: 'dateRange', message: 'startDate cannot be later than endDate' });
      }
    }

    return errors;
  }

  /**
   * Validates target date filter for Daily Report.
   * 
   * @param {Object} filters - { date }
   * @returns {Array<Object>}
   */
  function validateDailyFilters(filters) {
    const errors = [];
    if (!filters) return errors;

    if (filters.date && !isValidDate(filters.date)) {
      errors.push({ field: 'date', message: `Invalid target date for daily report: '${filters.date}'` });
    }

    return errors;
  }

  /**
   * Validates month and year inputs for Monthly Report.
   * 
   * @param {Object} filters - { month, year }
   * @returns {Array<Object>}
   */
  function validateMonthlyFilters(filters) {
    const errors = [];
    if (!filters) return errors;

    if (filters.month !== undefined && filters.month !== null) {
      const m = Number(filters.month);
      if (isNaN(m) || m < 1 || m > 12) {
        errors.push({ field: 'month', message: 'Month must be an integer between 1 and 12' });
      }
    }

    if (filters.year !== undefined && filters.year !== null) {
      const y = Number(filters.year);
      if (isNaN(y) || y < 2000 || y > 2100) {
        errors.push({ field: 'year', message: 'Year must be a 4-digit valid year (e.g. 2026)' });
      }
    }

    return errors;
  }

  /**
   * Validates payload for export actions (PDF, EXCEL, CSV).
   * 
   * @param {Object} payload - { reportType, format, title, filters, customData }
   * @returns {Array<Object>}
   */
  function validateExportPayload(payload) {
    const errors = [];
    if (!payload || typeof payload !== 'object') {
      errors.push({ field: 'payload', message: 'Export payload must be a non-empty object' });
      return errors;
    }

    const validReportTypes = ['PRODUCTION', 'VENDOR', 'QC', 'DAILY', 'MONTHLY', 'SUMMARY', 'CUSTOM'];
    if (!payload.reportType || validReportTypes.indexOf(String(payload.reportType).toUpperCase()) === -1) {
      errors.push({ field: 'reportType', message: `Invalid or missing reportType. Allowed: ${validReportTypes.join(', ')}` });
    }

    const validFormats = ['PDF', 'EXCEL', 'CSV', 'XLSX', 'XLS'];
    if (!payload.format || validFormats.indexOf(String(payload.format).toUpperCase()) === -1) {
      errors.push({ field: 'format', message: `Invalid or missing export format. Allowed: ${validFormats.join(', ')}` });
    }

    if (payload.filters) {
      const filterErrors = validateReportFilters(payload.filters);
      errors.push.apply(errors, filterErrors);
    }

    return errors;
  }

  return {
    validateReportFilters: validateReportFilters,
    validateDailyFilters: validateDailyFilters,
    validateMonthlyFilters: validateMonthlyFilters,
    validateExportPayload: validateExportPayload
  };
})();
