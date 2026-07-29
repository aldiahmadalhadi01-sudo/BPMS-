/**
 * Body & Paint Management System (BPMS) - Chart Service
 * 
 * Formats raw metrics and analytics into structured chart-ready datasets
 * (labels, series data, colors, percentages) for frontend UI visualization libraries
 * (Recharts, Chart.js, D3).
 * 
 * @module ChartService
 */

const ChartService = (function () {
  'use strict';

  // Palette constants matching BPMS design tokens
  const STAGE_COLORS = {
    BUFFER: '#94A3B8',      // Slate
    DISASSEMBLY: '#3B82F6',  // Blue
    BODY_REPAIR: '#F59E0B',  // Amber
    SURFACE_PREP: '#8B5CF6', // Purple
    SPRAY_BOOTH: '#EC4899',   // Pink
    REASSEMBLY: '#10B981',   // Emerald
    FINAL_QC: '#06B6D4',     // Cyan
    DELIVERY: '#22C55E'      // Green
  };

  const REASON_COLORS = {
    WAITING_PARTS: '#EF4444',     // Red
    WAITING_INSURANCE: '#F97316', // Orange
    WAITING_CUSTOMER: '#EAB308',  // Yellow
    SUBLET_EXTERNAL: '#8B5CF6',   // Purple
    MANPOWER_ABSENT: '#64748B'    // Slate
  };

  /**
   * Generates chart data for WIP distribution by stage (Donut/Bar Chart).
   * 
   * @param {Object} [filters]
   * @returns {Object} { labels, series, items: [{ stage, count, pct, color }] }
   */
  function getWIPByStageChart(filters) {
    const wip = KPIService.getWIPMetrics(filters);
    const total = wip.totalWIP || 1;

    const items = Object.keys(wip.stageBreakdown).map(stage => {
      const count = wip.stageBreakdown[stage];
      const pct = Number(((count / total) * 100).toFixed(1));
      return {
        stage: stage,
        label: stage.replace('_', ' '),
        count: count,
        pct: pct,
        color: STAGE_COLORS[stage] || '#64748B'
      };
    });

    return {
      title: 'Work In Progress by Stage',
      totalWIP: wip.totalWIP,
      labels: items.map(i => i.label),
      series: items.map(i => i.count),
      items: items,
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Generates time-series chart data comparing Unit In vs Unit Out.
   * 
   * @param {Object} [filters]
   * @returns {Object} { labels, series: [{ name: 'Unit In', data: [] }, { name: 'Unit Out', data: [] }] }
   */
  function getUnitInVsOutChart(filters) {
    const unitIn = KPIService.getUnitInMetrics(filters);
    const unitOut = KPIService.getUnitOutMetrics(filters);

    const labels = ['Today', 'This Week', 'This Month'];

    return {
      title: 'Vehicle Throughput: Unit In vs Unit Out',
      labels: labels,
      series: [
        {
          name: 'Unit In (Registered)',
          color: '#3B82F6',
          data: [unitIn.today, unitIn.thisWeek, unitIn.thisMonth]
        },
        {
          name: 'Unit Out (Completed)',
          color: '#10B981',
          data: [unitOut.today, unitOut.thisWeek, unitOut.thisMonth]
        }
      ],
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Generates horizontal bar chart comparing Target SLA vs Actual Repair Time per stage.
   * 
   * @param {Object} [filters]
   * @returns {Object} { labels, series: [{ name: 'Target SLA (Hours)', data: [] }, { name: 'Actual Avg (Hours)', data: [] }] }
   */
  function getAverageRepairTimeByStageChart(filters) {
    const repairTime = KPIService.getAverageRepairTime(filters);
    const stages = Object.keys(repairTime.perStageBreakdown);

    const labels = stages.map(s => s.replace('_', ' '));
    const targetData = stages.map(s => repairTime.perStageBreakdown[s].targetSlaHours);
    const actualData = stages.map(s => repairTime.perStageBreakdown[s].avgHours);

    return {
      title: 'Average Repair Cycle Time vs Target SLA (Hours)',
      labels: labels,
      series: [
        {
          name: 'Target SLA (Hours)',
          color: '#94A3B8',
          data: targetData
        },
        {
          name: 'Actual Avg Duration (Hours)',
          color: '#F59E0B',
          data: actualData
        }
      ],
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Generates Pie/Donut chart data for Job Stop hold reasons distribution.
   * 
   * @param {Object} [filters]
   * @returns {Object} { labels, series, items: [{ reason, hours, pct, color }] }
   */
  function getDelayReasonsChart(filters) {
    const delays = KPIService.getDelayMetrics(filters);
    const totalHours = delays.totalStoppedHours || 1;

    const items = Object.keys(delays.reasonHours).map(reason => {
      const hrs = delays.reasonHours[reason];
      const pct = Number(((hrs / totalHours) * 100).toFixed(1));
      return {
        reason: reason,
        label: reason.replace('_', ' '),
        hours: hrs,
        count: delays.reasonCounts[reason] || 0,
        pct: pct,
        color: REASON_COLORS[reason] || '#64748B'
      };
    });

    return {
      title: 'Job Stop Hold Reasons & Duration Impact',
      totalStoppedHours: delays.totalStoppedHours,
      labels: items.map(i => i.label),
      series: items.map(i => i.hours),
      items: items,
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Generates trend chart data for QC First-Pass Yield vs Rework Rate.
   * 
   * @param {Object} [filters]
   * @returns {Object} Gauge/Bar representation of QC Quality metrics.
   */
  function getQCReworkTrendChart(filters) {
    const rework = KPIService.getReworkMetrics(filters);

    return {
      title: 'Quality Control: First-Pass Yield vs Rework Rate',
      gauge: {
        firstPassYieldPct: rework.firstPassYieldPct,
        reworkRatePct: rework.reworkRatePct,
        targetPassYieldPct: 95.0
      },
      byStageBar: {
        labels: Object.keys(rework.reworkByStage).map(s => s.replace('_', ' ')),
        series: [
          {
            name: 'Rework Count',
            color: '#EF4444',
            data: Object.values(rework.reworkByStage)
          }
        ]
      },
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Generates Vendor Performance comparison chart.
   * 
   * @param {Object} [filters]
   * @returns {Object} Vendor Scorecard chart payload.
   */
  function getVendorPerformanceChart(filters) {
    const vendorMetrics = KPIService.getVendorPerformanceMetrics(filters);

    return {
      title: 'Vendor Performance Scorecard',
      summary: {
        avgLeadTimeDays: vendorMetrics.avgLeadTimeDays,
        slaCompliancePct: vendorMetrics.slaCompliancePct,
        partsDefectRatePct: vendorMetrics.partsDefectRatePct
      },
      labels: vendorMetrics.vendorBreakdown.map(v => v.vendorName),
      series: [
        {
          name: 'Rating',
          data: vendorMetrics.vendorBreakdown.map(v => v.rating)
        }
      ],
      updatedAt: Utils.formatIsoDate()
    };
  }

  return {
    getWIPByStageChart: getWIPByStageChart,
    getUnitInVsOutChart: getUnitInVsOutChart,
    getAverageRepairTimeByStageChart: getAverageRepairTimeByStageChart,
    getDelayReasonsChart: getDelayReasonsChart,
    getQCReworkTrendChart: getQCReworkTrendChart,
    getVendorPerformanceChart: getVendorPerformanceChart
  };
})();
