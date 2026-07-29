/**
 * Body & Paint Management System (BPMS) - Dashboard Controller
 * 
 * Handles Executive, Production, Vendor, and QC dashboards, Realtime KPIs,
 * Historical Analytics, Chart Datasets, and Cache Management.
 * 
 * @module DashboardController
 */

const DashboardController = (function () {
  'use strict';

  /**
   * Helper to execute DashboardValidator on query or body.
   * @private
   */
  function validate(req) {
    if (typeof DashboardValidator !== 'undefined' && DashboardValidator.validateQuery) {
      const params = req.query || req.body || {};
      const errors = DashboardValidator.validateQuery(params);
      if (errors && errors.length > 0) {
        BaseController.validationError(errors, 'Dashboard query validation failed');
      }
    }
  }

  /**
   * GET /dashboard/executive or action=dashboard/executive
   * Returns executive high-level metrics, revenue, throughput, and SLAs.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getExecutive(req) {
    return BaseController.logExecution('DashboardController.getExecutive', function () {
      validate(req);
      const data = DashboardService.getExecutiveDashboard(req.query);
      return BaseController.success(data, 'Executive dashboard retrieved successfully');
    });
  }

  /**
   * GET /dashboard/production or action=dashboard/production
   * Returns operational stage counts, WIP bottlenecks, and technician workloads.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getProduction(req) {
    return BaseController.logExecution('DashboardController.getProduction', function () {
      validate(req);
      const data = DashboardService.getProductionDashboard(req.query);
      return BaseController.success(data, 'Production dashboard retrieved successfully');
    });
  }

  /**
   * GET /dashboard/vendor or action=dashboard/vendor
   * Returns vendor lead times, quality scores, and active sublet jobs.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getVendor(req) {
    return BaseController.logExecution('DashboardController.getVendor', function () {
      validate(req);
      const data = DashboardService.getVendorDashboard(req.query);
      return BaseController.success(data, 'Vendor dashboard retrieved successfully');
    });
  }

  /**
   * GET /dashboard/qc or action=dashboard/qc
   * Returns quality pass rates, rework trends, and defect categories.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getQC(req) {
    return BaseController.logExecution('DashboardController.getQC', function () {
      validate(req);
      const data = DashboardService.getQCDashboard(req.query);
      return BaseController.success(data, 'QC dashboard retrieved successfully');
    });
  }

  /**
   * GET /dashboard/kpis or action=dashboard/kpis
   * Returns realtime KPI cards (Lead Time, Cycle Time, WIP, On-Time Rate).
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getKPIs(req) {
    return BaseController.logExecution('DashboardController.getKPIs', function () {
      validate(req);
      const data = DashboardService.getAllRealtimeKPIs(req.query);
      return BaseController.success(data, 'Realtime KPIs retrieved successfully');
    });
  }

  /**
   * GET /dashboard/analytics or action=dashboard/analytics
   * Returns historical trends, stage bottlenecks, cost of quality, and cycle distributions.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getAnalytics(req) {
    return BaseController.logExecution('DashboardController.getAnalytics', function () {
      validate(req);
      const filters = req.query || {};
      const data = {
        trends: AnalyticsService.getHistoricalTrends(filters),
        bottlenecks: AnalyticsService.getStageBottleneckAnalysis(filters),
        costOfQuality: AnalyticsService.getCostOfQualityAnalysis(filters),
        cycleTimeDistribution: AnalyticsService.getCycleTimeDistribution(filters),
        updatedAt: Utils.formatIsoDate()
      };
      return BaseController.success(data, 'Deep analytics data retrieved successfully');
    });
  }

  /**
   * GET /dashboard/charts or action=dashboard/charts
   * Returns formatted chart datasets for Recharts / UI charts.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getCharts(req) {
    return BaseController.logExecution('DashboardController.getCharts', function () {
      validate(req);
      const filters = req.query || {};
      const data = {
        wipByStage: ChartService.getWIPByStageChart(filters),
        unitInVsOut: ChartService.getUnitInVsOutChart(filters),
        repairTimeVsSla: ChartService.getAverageRepairTimeByStageChart(filters),
        delayReasons: ChartService.getDelayReasonsChart(filters),
        qcRework: ChartService.getQCReworkTrendChart(filters),
        vendorPerformance: ChartService.getVendorPerformanceChart(filters),
        updatedAt: Utils.formatIsoDate()
      };
      return BaseController.success(data, 'Visualization chart datasets retrieved successfully');
    });
  }

  /**
   * POST /dashboard/clear-cache or action=dashboard/clear-cache
   * Flushes dashboard & analytics cache in CacheService.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function clearCache(req) {
    return BaseController.logExecution('DashboardController.clearCache', function () {
      DashboardService.clearCache();
      return BaseController.success({ cleared: true }, 'Dashboard & analytics cache cleared successfully');
    });
  }

  return {
    getExecutive: getExecutive,
    getProduction: getProduction,
    getVendor: getVendor,
    getQC: getQC,
    getKPIs: getKPIs,
    getAnalytics: getAnalytics,
    getCharts: getCharts,
    clearCache: clearCache
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DashboardController;
}
