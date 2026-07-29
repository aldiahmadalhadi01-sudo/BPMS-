/**
 * Body & Paint Management System (BPMS) - Analytics Service
 * 
 * Provides deep operational intelligence, historical trend analysis, bottleneck identification,
 * cost of quality impact assessments, and statistical cycle time distributions.
 * 
 * @module AnalyticsService
 */

const AnalyticsService = (function () {
  'use strict';

  /**
   * Helper to compute statistical percentiles.
   * @private
   */
  function calculatePercentile(numbers, percentile) {
    if (!numbers || numbers.length === 0) return 0;
    const sorted = numbers.slice().sort((a, b) => a - b);
    const index = (percentile / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;
    if (upper >= sorted.length) return sorted[sorted.length - 1];
    return Number((sorted[lower] * (1 - weight) + sorted[upper] * weight).toFixed(2));
  }

  /**
   * Aggregates historical operational trends over 30-day, 90-day, YTD, or custom range.
   * 
   * @param {Object} [filters] - { startDate, endDate, period }
   * @returns {Object} Historical trend analysis dataset.
   */
  function getHistoricalTrends(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const jobs = dataset.jobs || [];

    const now = new Date();
    let startDate = opts.startDate ? new Date(opts.startDate) : new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
    let endDate = opts.endDate ? new Date(opts.endDate) : now;

    // Filter jobs within timeframe
    const rangeJobs = jobs.filter(j => {
      const dt = new Date(j.createdAt || j.registrationDate);
      return !isNaN(dt.getTime()) && dt >= startDate && dt <= endDate;
    });

    const totalRegistered = rangeJobs.length;
    const totalCompleted = rangeJobs.filter(j => j.statusId === JPCBStatus.JOB_STATUS.COMPLETED || j.statusId === JPCBStatus.JOB_STATUS.DELIVERED).length;
    const completionRatePct = totalRegistered > 0 ? Number(((totalCompleted / totalRegistered) * 100).toFixed(1)) : 0;

    return {
      period: opts.period || 'CUSTOM',
      startDate: Utils.formatDateShort(startDate),
      endDate: Utils.formatDateShort(endDate),
      summary: {
        totalRegistered: totalRegistered,
        totalCompleted: totalCompleted,
        completionRatePct: completionRatePct
      },
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Identifies workshop stage bottlenecks and queue congestion points.
   * 
   * @param {Object} [filters]
   * @returns {Object} Stage bottleneck ranking and stage velocity scores.
   */
  function getStageBottleneckAnalysis(filters) {
    const repairTime = KPIService.getAverageRepairTime(filters);
    const wip = KPIService.getWIPMetrics(filters);

    const stages = Object.keys(repairTime.perStageBreakdown);
    const bottleneckScores = stages.map(stage => {
      const stageData = repairTime.perStageBreakdown[stage];
      const activeWip = wip.stageBreakdown[stage] || 0;
      
      const varianceHrs = stageData.varianceHours;
      const slaBreachSeverity = varianceHrs > 0 ? (varianceHrs / stageData.targetSlaHours) * 50 : 0;
      const wipCongestionScore = activeWip * 10;
      
      const totalScore = Number((slaBreachSeverity + wipCongestionScore).toFixed(1));

      return {
        stage: stage,
        label: stage.replace('_', ' '),
        activeWip: activeWip,
        avgHours: stageData.avgHours,
        targetSlaHours: stageData.targetSlaHours,
        varianceHours: varianceHrs,
        bottleneckScore: totalScore,
        isBottleneck: totalScore > 30 || varianceHrs > 5
      };
    }).sort((a, b) => b.bottleneckScore - a.bottleneckScore);

    return {
      topBottleneckStage: bottleneckScores.length > 0 ? bottleneckScores[0].stage : null,
      rankings: bottleneckScores,
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Calculates financial and operational Cost of Quality (Rework & Delay Costs).
   * 
   * @param {Object} [filters]
   * @returns {Object} Estimated cost of rework hours and delay hold costs.
   */
  function getCostOfQualityAnalysis(filters) {
    const rework = KPIService.getReworkMetrics(filters);
    const delays = KPIService.getDelayMetrics(filters);

    // Standard labor rate estimation per hour ($50/hr)
    const HOURLY_LABOR_RATE = 50;

    // Estimate rework hours based on failure count
    const estimatedReworkHours = rework.totalFailed * 4; // Avg 4 hours rework per failed QC
    const totalReworkCost = estimatedReworkHours * HOURLY_LABOR_RATE;

    const totalDelayHours = delays.totalStoppedHours;
    const estimatedDelayCost = totalDelayHours * 15; // Opportunity cost per delay hour ($15/hr)

    return {
      reworkFailuresCount: rework.totalFailed,
      estimatedReworkHours: estimatedReworkHours,
      estimatedReworkCost: totalReworkCost,
      totalDelayHours: totalDelayHours,
      estimatedDelayCost: estimatedDelayCost,
      totalCostOfQuality: totalReworkCost + estimatedDelayCost,
      currency: 'USD',
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Statistical cycle time distribution (Min, Max, Mean, Median, P90).
   * 
   * @param {Object} [filters]
   * @returns {Object} Cycle time statistics in repair hours.
   */
  function getCycleTimeDistribution(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const jobs = dataset.jobs || [];

    const durations = [];
    jobs.forEach(j => {
      if ((j.statusId === JPCBStatus.JOB_STATUS.COMPLETED || j.statusId === JPCBStatus.JOB_STATUS.DELIVERED) && j.createdAt && (j.deliveredAt || j.updatedAt)) {
        const hrs = Utils.calculateDurationHours(j.createdAt, j.deliveredAt || j.updatedAt);
        if (hrs > 0 && hrs < 2000) {
          durations.push(hrs);
        }
      }
    });

    if (durations.length === 0) {
      return {
        sampleSize: 0,
        minHours: 0,
        maxHours: 0,
        meanHours: 0,
        medianHours: 0,
        p90Hours: 0,
        updatedAt: Utils.formatIsoDate()
      };
    }

    const min = Math.min(...durations);
    const max = Math.max(...durations);
    const sum = durations.reduce((a, b) => a + b, 0);
    const mean = Number((sum / durations.length).toFixed(2));
    const median = calculatePercentile(durations, 50);
    const p90 = calculatePercentile(durations, 90);

    return {
      sampleSize: durations.length,
      minHours: Number(min.toFixed(2)),
      maxHours: Number(max.toFixed(2)),
      meanHours: mean,
      medianHours: median,
      p90Hours: p90,
      updatedAt: Utils.formatIsoDate()
    };
  }

  return {
    getHistoricalTrends: getHistoricalTrends,
    getStageBottleneckAnalysis: getStageBottleneckAnalysis,
    getCostOfQualityAnalysis: getCostOfQualityAnalysis,
    getCycleTimeDistribution: getCycleTimeDistribution
  };
})();
