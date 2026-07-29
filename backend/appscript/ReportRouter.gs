/**
 * Body & Paint Management System (BPMS) - Report Router
 * 
 * Registers REST API endpoints for Production, Vendor, QC, Daily, Monthly, and Executive
 * Summary reports, as well as PDF, Excel, and CSV file exports by delegating to ReportController.
 * 
 * @module ReportRouter
 */

const ReportRouter = (function () {
  'use strict';

  function init() {
    // 1. Production Report (GET / POST report/production)
    Router.get('report/production', ReportController.getProductionReport);
    Router.post('report/production', ReportController.getProductionReport);

    // 2. Vendor Report (GET / POST report/vendor)
    Router.get('report/vendor', ReportController.getVendorReport);
    Router.post('report/vendor', ReportController.getVendorReport);

    // 3. QC Report (GET / POST report/qc)
    Router.get('report/qc', ReportController.getQcReport);
    Router.post('report/qc', ReportController.getQcReport);

    // 4. Daily Report (GET / POST report/daily)
    Router.get('report/daily', ReportController.getDailyReport);
    Router.post('report/daily', ReportController.getDailyReport);

    // 5. Monthly Report (GET / POST report/monthly)
    Router.get('report/monthly', ReportController.getMonthlyReport);
    Router.post('report/monthly', ReportController.getMonthlyReport);

    // 6. Executive Summary Report (GET / POST report/summary)
    Router.get('report/summary', ReportController.getSummaryReport);
    Router.post('report/summary', ReportController.getSummaryReport);

    // 7. Master Report Export Endpoint (POST report/export)
    Router.post('report/export', ReportController.exportReport);

    // 8. PDF Export Direct Shortcut (POST report/export/pdf)
    Router.post('report/export/pdf', ReportController.exportPdf);

    // 9. Excel Export Direct Shortcut (POST report/export/excel)
    Router.post('report/export/excel', ReportController.exportExcel);

    // 10. CSV Export Direct Shortcut (POST report/export/csv)
    Router.post('report/export/csv', ReportController.exportCsv);

    Logger.info('[ReportRouter] Successfully registered Report routes to ReportController');
  }

  // Auto-initialize routes on script load
  init();

  return {
    init: init
  };
})();
