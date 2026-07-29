/**
 * Body & Paint Management System (BPMS) - Dashboard Router
 * 
 * Registers API routes for Executive, Production, Vendor, QC dashboards,
 * Realtime KPIs, Analytics, Chart datasets, and Cache management by delegating
 * to DashboardController.
 * 
 * @module DashboardRouter
 */

const DashboardRouter = (function () {
  'use strict';

  function init() {
    // 1. Executive Dashboard: GET /dashboard/executive or action=dashboard/executive
    Router.get('dashboard/executive', DashboardController.getExecutive);

    // 2. Production Dashboard: GET /dashboard/production or action=dashboard/production
    Router.get('dashboard/production', DashboardController.getProduction);

    // 3. Vendor Dashboard: GET /dashboard/vendor or action=dashboard/vendor
    Router.get('dashboard/vendor', DashboardController.getVendor);

    // 4. QC Dashboard: GET /dashboard/qc or action=dashboard/qc
    Router.get('dashboard/qc', DashboardController.getQC);

    // 5. Realtime KPIs: GET /dashboard/kpis or action=dashboard/kpis
    Router.get('dashboard/kpis', DashboardController.getKPIs);

    // 6. Deep Analytics: GET /dashboard/analytics or action=dashboard/analytics
    Router.get('dashboard/analytics', DashboardController.getAnalytics);

    // 7. Visualization Chart Datasets: GET /dashboard/charts or action=dashboard/charts
    Router.get('dashboard/charts', DashboardController.getCharts);

    // 8. Clear Cache: POST /dashboard/clear-cache or action=dashboard/clear-cache
    Router.post('dashboard/clear-cache', DashboardController.clearCache);

    Logger.info('[DashboardRouter] Successfully registered Dashboard routes to DashboardController');
  }

  // Auto-initialize routes on script load
  init();

  return {
    init: init
  };
})();
