/**
 * Body & Paint Management System (BPMS) - Dashboard Service
 * 
 * High-level orchestrator providing role-specific dashboard views:
 * - Executive Dashboard
 * - Production Dashboard
 * - Vendor Dashboard
 * - QC Dashboard
 * - Realtime KPI consolidator
 * - Cache invalidation utilities
 * 
 * @module DashboardService
 */

const DashboardService = (function () {
  'use strict';

  const DASH_CACHE_PREFIX = 'bpms_dash_svc_';
  const DASH_CACHE_TTL = 120; // 2 minutes

  /**
   * Cached helper for service queries.
   * @private
   */
  function fetchWithCache(key, fetcher, forceRefresh) {
    const cacheKey = DASH_CACHE_PREFIX + key;
    const cache = CacheService.getScriptCache();

    if (!forceRefresh) {
      try {
        const cached = cache.get(cacheKey);
        if (cached) {
          const parsed = Utils.safeJsonParse(cached, null);
          if (parsed !== null) return parsed;
        }
      } catch (e) {
        Logger.warn(`[DashboardService] Cache read error for '${key}': ${e.message}`);
      }
    }

    const data = fetcher();
    try {
      if (data) {
        const str = JSON.stringify(data);
        if (str.length < 100000) {
          cache.put(cacheKey, str, DASH_CACHE_TTL);
        }
      }
    } catch (e) {
      Logger.warn(`[DashboardService] Cache write error for '${key}': ${e.message}`);
    }

    return data;
  }

  /**
   * Clears service and repository dashboard caches.
   */
  function clearCache() {
    DashboardRepository.clearCache();
    try {
      const cache = CacheService.getScriptCache();
      const keys = ['exec', 'prod', 'vendor', 'qc', 'all_kpis'].map(k => DASH_CACHE_PREFIX + k);
      cache.removeAll(keys);
      Logger.info('[DashboardService] Dashboard service cache cleared');
    } catch (err) {
      Logger.error(`[DashboardService] Error clearing cache: ${err.message}`);
    }
  }

  /**
   * Executive Dashboard payload.
   * High-level executive KPIs, monthly throughput, SLA %, Cost of Quality, Bottlenecks.
   * 
   * @param {Object} [filters]
   * @returns {Object} Executive Dashboard payload.
   */
  function getExecutiveDashboard(filters) {
    const opts = filters || {};
    return fetchWithCache('exec', function () {
      const wip = KPIService.getWIPMetrics(opts);
      const unitIn = KPIService.getUnitInMetrics(opts);
      const unitOut = KPIService.getUnitOutMetrics(opts);
      const repairTime = KPIService.getAverageRepairTime(opts);
      const sla = KPIService.getSLAMetrics(opts);
      const rework = KPIService.getReworkMetrics(opts);
      const delays = KPIService.getDelayMetrics(opts);
      const bottlenecks = AnalyticsService.getStageBottleneckAnalysis(opts);
      const qualityCost = AnalyticsService.getCostOfQualityAnalysis(opts);

      return {
        dashboardType: 'EXECUTIVE',
        kpis: {
          totalWIP: wip.totalWIP,
          unitInMonthly: unitIn.thisMonth,
          unitOutMonthly: unitOut.thisMonth,
          avgRepairDays: repairTime.avgOverallDays,
          slaPassRatePct: sla.slaPassRatePct,
          firstPassYieldPct: rework.firstPassYieldPct,
          activeHoldsCount: delays.activeHoldsCount,
          totalDelayHours: delays.totalStoppedHours
        },
        charts: {
          wipByStage: ChartService.getWIPByStageChart(opts),
          throughput: ChartService.getUnitInVsOutChart(opts),
          delayReasons: ChartService.getDelayReasonsChart(opts)
        },
        bottlenecks: {
          topBottleneckStage: bottlenecks.topBottleneckStage,
          rankings: bottlenecks.rankings.slice(0, 3)
        },
        costOfQuality: qualityCost,
        updatedAt: Utils.formatIsoDate()
      };
    }, opts.forceRefresh);
  }

  /**
   * Production Dashboard payload.
   * Granular shop floor operational metrics: WIP by Stage, Stall Utilization, Urgent Breaches, Active Stops.
   * 
   * @param {Object} [filters]
   * @returns {Object} Production Dashboard payload.
   */
  function getProductionDashboard(filters) {
    const opts = filters || {};
    return fetchWithCache('prod', function () {
      const wip = KPIService.getWIPMetrics(opts);
      const delays = KPIService.getDelayMetrics(opts);
      const sla = KPIService.getSLAMetrics(opts);
      const bottlenecks = AnalyticsService.getStageBottleneckAnalysis(opts);

      return {
        dashboardType: 'PRODUCTION',
        summary: {
          totalWIP: wip.totalWIP,
          occupiedStalls: wip.occupiedStalls,
          totalStalls: wip.totalStalls,
          stallUtilizationPct: wip.stallUtilizationPct,
          activeHoldsCount: delays.activeHoldsCount,
          slaBreachCount: sla.totalBreached
        },
        activeHolds: delays.activeHolds,
        urgentSlaBreaches: sla.breachList,
        charts: {
          wipByStage: ChartService.getWIPByStageChart(opts),
          repairTimeVsSla: ChartService.getAverageRepairTimeByStageChart(opts),
          delayReasons: ChartService.getDelayReasonsChart(opts)
        },
        stageBottlenecks: bottlenecks.rankings,
        updatedAt: Utils.formatIsoDate()
      };
    }, opts.forceRefresh);
  }

  /**
   * Vendor Dashboard payload.
   * Supplier performance scorecard, parts requisition lead times, defect rates.
   * 
   * @param {Object} [filters]
   * @returns {Object} Vendor Dashboard payload.
   */
  function getVendorDashboard(filters) {
    const opts = filters || {};
    return fetchWithCache('vendor', function () {
      const vendorMetrics = KPIService.getVendorPerformanceMetrics(opts);
      const chart = ChartService.getVendorPerformanceChart(opts);

      return {
        dashboardType: 'VENDOR',
        summary: {
          totalVendors: vendorMetrics.totalVendors,
          activeRequisitionsCount: vendorMetrics.activeRequisitionsCount,
          completedOrdersCount: vendorMetrics.totalCompletedOrders,
          avgLeadTimeDays: vendorMetrics.avgLeadTimeDays,
          slaCompliancePct: vendorMetrics.slaCompliancePct,
          partsDefectRatePct: vendorMetrics.partsDefectRatePct
        },
        chart: chart,
        vendorBreakdown: vendorMetrics.vendorBreakdown,
        updatedAt: Utils.formatIsoDate()
      };
    }, opts.forceRefresh);
  }

  /**
   * QC Dashboard payload.
   * Quality Control first-pass yield %, failure rate, rework count by stage.
   * 
   * @param {Object} [filters]
   * @returns {Object} QC Dashboard payload.
   */
  function getQCDashboard(filters) {
    const opts = filters || {};
    return fetchWithCache('qc', function () {
      const rework = KPIService.getReworkMetrics(opts);
      const qcChart = ChartService.getQCReworkTrendChart(opts);

      return {
        dashboardType: 'QUALITY_CONTROL',
        summary: {
          totalQCInspections: rework.totalQCInspections,
          totalPassed: rework.totalPassed,
          totalFailed: rework.totalFailed,
          reworkRatePct: rework.reworkRatePct,
          firstPassYieldPct: rework.firstPassYieldPct
        },
        reworkByStage: rework.reworkByStage,
        charts: {
          qualityGaugeAndBar: qcChart
        },
        updatedAt: Utils.formatIsoDate()
      };
    }, opts.forceRefresh);
  }

  /**
   * Consolidates all Realtime KPIs in a single call.
   * 
   * @param {Object} [filters]
   * @returns {Object} Consolidated Realtime KPI object.
   */
  function getAllRealtimeKPIs(filters) {
    const opts = filters || {};
    return fetchWithCache('all_kpis', function () {
      return {
        averageRepairTime: KPIService.getAverageRepairTime(opts),
        wip: KPIService.getWIPMetrics(opts),
        unitIn: KPIService.getUnitInMetrics(opts),
        unitOut: KPIService.getUnitOutMetrics(opts),
        vendorPerformance: KPIService.getVendorPerformanceMetrics(opts),
        sla: KPIService.getSLAMetrics(opts),
        delay: KPIService.getDelayMetrics(opts),
        rework: KPIService.getReworkMetrics(opts),
        updatedAt: Utils.formatIsoDate()
      };
    }, opts.forceRefresh);
  }

  return {
    clearCache: clearCache,
    getExecutiveDashboard: getExecutiveDashboard,
    getProductionDashboard: getProductionDashboard,
    getVendorDashboard: getVendorDashboard,
    getQCDashboard: getQCDashboard,
    getAllRealtimeKPIs: getAllRealtimeKPIs
  };
})();
