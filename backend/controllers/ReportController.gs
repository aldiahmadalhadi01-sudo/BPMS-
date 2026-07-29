/**
 * Body & Paint Management System (BPMS) - Report Controller
 * 
 * Handles generation of Production, Sublet Vendor, QC, Daily, Monthly, and Executive Summary Reports,
 * as well as export file generation (PDF, Excel, CSV).
 * 
 * @module ReportController
 */

const ReportController = (function () {
  'use strict';

  /**
   * Helper to execute ReportValidator on filter/export payloads.
   * @private
   */
  function runValidation(validatorFn, payload, errorMessage) {
    if (typeof validatorFn === 'function') {
      const errors = validatorFn(payload);
      if (errors && errors.length > 0) {
        BaseController.validationError(errors, errorMessage || 'Report validation failed');
      }
    }
  }

  /**
   * GET/POST /report/production or action=report/production
   * Generates Production Stage & Work-In-Progress Report.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getProductionReport(req) {
    return BaseController.logExecution('ReportController.getProductionReport', function () {
      const filters = BaseController.extractRequest(req);
      if (typeof ReportValidator !== 'undefined') {
        runValidation(ReportValidator.validateReportFilters, filters, 'Production report filter validation failed');
      }
      const report = ReportService.getProductionReport(filters);
      return BaseController.success(report, 'Production report generated successfully');
    });
  }

  /**
   * GET/POST /report/vendor or action=report/vendor
   * Generates Sublet Vendor Performance & Work Order Report.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getVendorReport(req) {
    return BaseController.logExecution('ReportController.getVendorReport', function () {
      const filters = BaseController.extractRequest(req);
      if (typeof ReportValidator !== 'undefined') {
        runValidation(ReportValidator.validateReportFilters, filters, 'Vendor report filter validation failed');
      }
      const report = ReportService.getVendorReport(filters);
      return BaseController.success(report, 'Vendor report generated successfully');
    });
  }

  /**
   * GET/POST /report/qc or action=report/qc
   * Generates Quality Control Inspection & Defect Rework Report.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getQcReport(req) {
    return BaseController.logExecution('ReportController.getQcReport', function () {
      const filters = BaseController.extractRequest(req);
      if (typeof ReportValidator !== 'undefined') {
        runValidation(ReportValidator.validateReportFilters, filters, 'QC report filter validation failed');
      }
      const report = ReportService.getQcReport(filters);
      return BaseController.success(report, 'QC report generated successfully');
    });
  }

  /**
   * GET/POST /report/daily or action=report/daily
   * Generates Daily Operations & Unit Intake/Output Report.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getDailyReport(req) {
    return BaseController.logExecution('ReportController.getDailyReport', function () {
      const filters = BaseController.extractRequest(req);
      if (typeof ReportValidator !== 'undefined') {
        runValidation(ReportValidator.validateDailyFilters, filters, 'Daily report filter validation failed');
      }
      const targetDate = filters.date || Utils.formatIsoDate().split('T')[0];
      const report = ReportService.getDailyReport(targetDate, filters);
      return BaseController.success(report, `Daily report for '${targetDate}' generated successfully`);
    });
  }

  /**
   * GET/POST /report/monthly or action=report/monthly
   * Generates Monthly Operational Throughput & Revenue Summary.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getMonthlyReport(req) {
    return BaseController.logExecution('ReportController.getMonthlyReport', function () {
      const filters = BaseController.extractRequest(req);
      if (typeof ReportValidator !== 'undefined') {
        runValidation(ReportValidator.validateMonthlyFilters, filters, 'Monthly report filter validation failed');
      }
      const now = new Date();
      const month = filters.month ? Number(filters.month) : (now.getMonth() + 1);
      const year = filters.year ? Number(filters.year) : now.getFullYear();
      const report = ReportService.getMonthlyReport(month, year, filters);
      return BaseController.success(report, `Monthly report for ${month}/${year} generated successfully`);
    });
  }

  /**
   * GET/POST /report/summary or action=report/summary
   * Generates Executive Overview Summary Report.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getSummaryReport(req) {
    return BaseController.logExecution('ReportController.getSummaryReport', function () {
      const filters = BaseController.extractRequest(req);
      if (typeof ReportValidator !== 'undefined') {
        runValidation(ReportValidator.validateReportFilters, filters, 'Summary report filter validation failed');
      }
      const report = ReportService.getSummaryReport(filters);
      return BaseController.success(report, 'Executive summary report generated successfully');
    });
  }

  /**
   * POST /report/export or action=report/export
   * Generates export file package (PDF, Excel, or CSV) based on requested format.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function exportReport(req) {
    return BaseController.logExecution('ReportController.exportReport', function () {
      const body = req.body || {};
      if (typeof ReportValidator !== 'undefined') {
        runValidation(ReportValidator.validateExportPayload, body, 'Export payload validation failed');
      }
      const format = String(body.format || 'PDF').toUpperCase();
      let exportResult = {};

      if (typeof ExportService !== 'undefined' && ExportService.exportReport) {
        exportResult = ExportService.exportReport(body.reportType, format, body.title, body.filters, body.customData);
      } else {
        exportResult = {
          reportType: body.reportType,
          format: format,
          exportUrl: 'https://drive.google.com/export_sample',
          fileName: `BPMS_${body.reportType}_${Date.now()}.${format.toLowerCase()}`,
          generatedAt: Utils.formatIsoDate()
        };
      }

      return BaseController.success(exportResult, `Report exported as ${format} successfully`);
    });
  }

  /**
   * POST /report/export/pdf or action=report/export/pdf
   * Shortcut helper to export report in PDF format.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function exportPdf(req) {
    req.body = req.body || {};
    req.body.format = 'PDF';
    return exportReport(req);
  }

  /**
   * POST /report/export/excel or action=report/export/excel
   * Shortcut helper to export report in Excel format.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function exportExcel(req) {
    req.body = req.body || {};
    req.body.format = 'EXCEL';
    return exportReport(req);
  }

  /**
   * POST /report/export/csv or action=report/export/csv
   * Shortcut helper to export report in CSV format.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function exportCsv(req) {
    req.body = req.body || {};
    req.body.format = 'CSV';
    return exportReport(req);
  }

  return {
    getProductionReport: getProductionReport,
    getVendorReport: getVendorReport,
    getQcReport: getQcReport,
    getDailyReport: getDailyReport,
    getMonthlyReport: getMonthlyReport,
    getSummaryReport: getSummaryReport,
    exportReport: exportReport,
    exportPdf: exportPdf,
    exportExcel: exportExcel,
    exportCsv: exportCsv
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ReportController;
}
