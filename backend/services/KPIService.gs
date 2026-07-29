/**
 * Body & Paint Management System (BPMS) - KPI Service
 * 
 * Computes real-time Key Performance Indicators (KPIs):
 * - Average Repair Time (overall & per stage)
 * - Work In Progress (WIP total, stage breakdown, stall utilization)
 * - Unit In (daily, weekly, monthly incoming vehicles)
 * - Unit Out (daily, weekly, monthly completed/delivered vehicles)
 * - Vendor Performance (fulfillment lead times, SLA compliance, rework rate)
 * - SLA Compliance & Breach tracking
 * - Delay Metrics (total stop hours, hold reason distribution)
 * - Rework Metrics (QC failure rate, First-Pass Yield, stage rework count)
 * 
 * @module KPIService
 */

const KPIService = (function () {
  'use strict';

  /**
   * Helper to filter date within range.
   * @private
   */
  function isDateInRange(dateStr, startDateStr, endDateStr) {
    if (!dateStr) return false;
    const time = new Date(dateStr).getTime();
    if (isNaN(time)) return false;

    if (startDateStr) {
      const start = new Date(startDateStr).getTime();
      if (!isNaN(start) && time < start) return false;
    }
    if (endDateStr) {
      const end = new Date(endDateStr).getTime();
      if (!isNaN(end) && time > end) return false;
    }
    return true;
  }

  /**
   * Helper to determine if date is today, this week, or this month.
   * @private
   */
  function getDateBucketFlags(dateStr) {
    if (!dateStr) return { isToday: false, isThisWeek: false, isThisMonth: false };
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return { isToday: false, isThisWeek: false, isThisMonth: false };

    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const isThisWeek = date >= startOfWeek && date <= endOfWeek;
    const isThisMonth = date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();

    return { isToday: isToday, isThisWeek: isThisWeek, isThisMonth: isThisMonth };
  }

  /**
   * Calculates Average Repair Time (Cycle Time) overall and per stage.
   * 
   * @param {Object} [filters] - { startDate, endDate, forceRefresh }
   * @returns {Object} Overall avg hours/days and per-stage repair time analysis.
   */
  function getAverageRepairTime(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const jobs = dataset.jobs || [];
    const processes = dataset.processes || [];

    // Filter completed/delivered jobs within range
    const finishedJobs = jobs.filter(j => {
      if (j.statusId !== JPCBStatus.JOB_STATUS.COMPLETED && j.statusId !== JPCBStatus.JOB_STATUS.DELIVERED) {
        return false;
      }
      const finishDate = j.deliveredAt || j.updatedAt || j.createdAt;
      return isDateInRange(finishDate, opts.startDate, opts.endDate);
    });

    let totalRepairHours = 0;
    let countedJobs = 0;

    finishedJobs.forEach(j => {
      const startAt = j.createdAt || j.promisedDate;
      const finishAt = j.deliveredAt || j.updatedAt;
      if (startAt && finishAt) {
        const hrs = Utils.calculateDurationHours(startAt, finishAt);
        if (hrs >= 0 && hrs < 2000) { // Reasonable upper bound guard
          totalRepairHours += hrs;
          countedJobs++;
        }
      }
    });

    const avgOverallHours = countedJobs > 0 ? Number((totalRepairHours / countedJobs).toFixed(2)) : 0;
    const avgOverallDays = Number((avgOverallHours / 24).toFixed(2));

    // Calculate per-stage average duration
    const stageMap = {};
    const stages = Object.values(JPCBStatus.STAGES);
    stages.forEach(s => {
      stageMap[s] = { totalHours: 0, count: 0, targetSlaHours: JPCBStatus.SLA_HOURS[s] || 24 };
    });

    processes.forEach(p => {
      if (p.isCompleted && p.startAt && p.finishAt) {
        const stageCode = String(p.processCode).toUpperCase();
        if (stageMap[stageCode]) {
          const hrs = Utils.calculateDurationHours(p.startAt, p.finishAt);
          if (hrs >= 0) {
            stageMap[stageCode].totalHours += hrs;
            stageMap[stageCode].count++;
          }
        }
      }
    });

    const perStage = {};
    stages.forEach(s => {
      const data = stageMap[s];
      const avgHrs = data.count > 0 ? Number((data.totalHours / data.count).toFixed(2)) : 0;
      perStage[s] = {
        avgHours: avgHrs,
        targetSlaHours: data.targetSlaHours,
        completedCount: data.count,
        varianceHours: Number((avgHrs - data.targetSlaHours).toFixed(2)),
        isWithinSLA: avgHrs <= data.targetSlaHours
      };
    });

    return {
      avgOverallHours: avgOverallHours,
      avgOverallDays: avgOverallDays,
      totalCompletedJobsCounted: countedJobs,
      perStageBreakdown: perStage,
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Calculates Work In Progress (WIP) metrics.
   * 
   * @param {Object} [filters] - { forceRefresh }
   * @returns {Object} Total WIP, breakdown by stage and stall, utilization %.
   */
  function getWIPMetrics(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const jobs = dataset.jobs || [];
    const stalls = dataset.stalls || [];

    // Active non-final jobs
    const activeJobs = jobs.filter(j => 
      j.statusId !== JPCBStatus.JOB_STATUS.DELIVERED && 
      j.statusId !== JPCBStatus.JOB_STATUS.CANCELLED
    );

    const totalWIP = activeJobs.length;

    // Stage distribution
    const stageCounts = {};
    Object.values(JPCBStatus.STAGES).forEach(s => { stageCounts[s] = 0; });

    activeJobs.forEach(j => {
      const stage = String(j.currentStage || JPCBStatus.STAGES.BUFFER).toUpperCase();
      if (stageCounts[stage] !== undefined) {
        stageCounts[stage]++;
      } else {
        stageCounts[stage] = 1;
      }
    });

    // Stall Utilization
    const totalStalls = stalls.length || 10;
    const occupiedStalls = stalls.filter(s => s.status === 'OCCUPIED' || s.isOccupied === true || s.currentJobId).length;
    const stallUtilizationPct = Number(((occupiedStalls / totalStalls) * 100).toFixed(1));

    return {
      totalWIP: totalWIP,
      stageBreakdown: stageCounts,
      occupiedStalls: occupiedStalls,
      totalStalls: totalStalls,
      stallUtilizationPct: Math.min(100, stallUtilizationPct),
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Calculates Unit In incoming vehicle metrics (daily, weekly, monthly).
   * 
   * @param {Object} [filters] - { forceRefresh }
   * @returns {Object} Daily, weekly, monthly Unit In counts.
   */
  function getUnitInMetrics(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const jobs = dataset.jobs || [];

    let todayCount = 0;
    let thisWeekCount = 0;
    let thisMonthCount = 0;

    jobs.forEach(j => {
      const regDate = j.createdAt || j.registrationDate;
      const flags = getDateBucketFlags(regDate);
      if (flags.isToday) todayCount++;
      if (flags.isThisWeek) thisWeekCount++;
      if (flags.isThisMonth) thisMonthCount++;
    });

    return {
      today: todayCount,
      thisWeek: thisWeekCount,
      thisMonth: thisMonthCount,
      totalRegistered: jobs.length,
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Calculates Unit Out completed/delivered vehicle metrics.
   * 
   * @param {Object} [filters] - { forceRefresh }
   * @returns {Object} Daily, weekly, monthly Unit Out counts.
   */
  function getUnitOutMetrics(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const jobs = dataset.jobs || [];

    let todayCount = 0;
    let thisWeekCount = 0;
    let thisMonthCount = 0;

    jobs.forEach(j => {
      if (j.statusId === JPCBStatus.JOB_STATUS.COMPLETED || j.statusId === JPCBStatus.JOB_STATUS.DELIVERED) {
        const delDate = j.deliveredAt || j.updatedAt;
        const flags = getDateBucketFlags(delDate);
        if (flags.isToday) todayCount++;
        if (flags.isThisWeek) thisWeekCount++;
        if (flags.isThisMonth) thisMonthCount++;
      }
    });

    return {
      today: todayCount,
      thisWeek: thisWeekCount,
      thisMonth: thisMonthCount,
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Calculates Vendor Performance Metrics (Parts fulfillment, lead time, defect rate).
   * 
   * @param {Object} [filters] - { vendorId, forceRefresh }
   * @returns {Object} Vendor performance scorecard metrics.
   */
  function getVendorPerformanceMetrics(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const vendors = dataset.vendors || [];
    const stops = dataset.stops || [];
    const qcLogs = dataset.qcLogs || [];

    const targetVendorId = opts.vendorId ? String(opts.vendorId).trim() : null;
    const vendorList = targetVendorId ? vendors.filter(v => String(v.vendorId) === targetVendorId) : vendors;

    // Waiting parts stops
    const partsStops = stops.filter(s => String(s.stopReason).toUpperCase() === JPCBStatus.STOP_REASON.WAITING_PARTS);

    let totalHoldHours = 0;
    partsStops.forEach(s => {
      totalHoldHours += Number(s.stoppedHours || 0);
    });

    const avgLeadTimeHours = partsStops.length > 0 ? Number((totalHoldHours / partsStops.length).toFixed(2)) : 0;
    const avgLeadTimeDays = Number((avgLeadTimeHours / 24).toFixed(1));

    // Part-related defects
    const partsDefects = qcLogs.filter(q => String(q.defectCategory).toUpperCase().includes('PART') || String(q.remark || '').toUpperCase().includes('PART'));
    const totalQCInspections = qcLogs.length || 1;
    const partsDefectRatePct = Number(((partsDefects.length / totalQCInspections) * 100).toFixed(1));

    return {
      totalVendors: vendors.length,
      activeRequisitionsCount: partsStops.filter(s => s.status === 'ACTIVE_STOP').length,
      totalCompletedOrders: partsStops.filter(s => s.status === 'RESOLVED').length,
      avgLeadTimeHours: avgLeadTimeHours,
      avgLeadTimeDays: avgLeadTimeDays,
      partsDefectRatePct: partsDefectRatePct,
      slaCompliancePct: Math.max(0, Number((100 - (avgLeadTimeDays * 5)).toFixed(1))), // Calculated SLA benchmark
      vendorBreakdown: vendorList.map(v => ({
        vendorId: v.vendorId,
        vendorName: v.vendorName || v.name || 'Vendor',
        category: v.category || 'Parts',
        rating: v.rating || 4.5,
        status: v.status || 'ACTIVE'
      })),
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Calculates SLA compliance metrics and lists active SLA breaches.
   * 
   * @param {Object} [filters] - { forceRefresh }
   * @returns {Object} SLA compliance rate %, breach count, urgent breaches list.
   */
  function getSLAMetrics(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const jobs = dataset.jobs || [];

    const activeJobs = jobs.filter(j => j.statusId !== JPCBStatus.JOB_STATUS.DELIVERED && j.statusId !== JPCBStatus.JOB_STATUS.CANCELLED);
    const nowTime = new Date().getTime();

    let totalOnTime = 0;
    let totalBreached = 0;
    const breachList = [];

    activeJobs.forEach(j => {
      const promised = j.promisedDate || j.targetDeliveryDate;
      if (promised) {
        const promisedTime = new Date(promised).getTime();
        if (!isNaN(promisedTime)) {
          if (nowTime > promisedTime) {
            totalBreached++;
            const delayHours = Utils.calculateDurationHours(promised, Utils.formatIsoDate());
            breachList.push({
              jobId: j.jobId,
              jobNo: j.jobNo,
              customerName: j.customerName,
              vehiclePlate: j.vehiclePlate || j.licensePlate,
              currentStage: j.currentStage,
              promisedDate: promised,
              delayHours: delayHours,
              priority: j.priority || 'NORMAL'
            });
          } else {
            totalOnTime++;
          }
        }
      }
    });

    const totalEvaluated = totalOnTime + totalBreached;
    const slaPassRatePct = totalEvaluated > 0 ? Number(((totalOnTime / totalEvaluated) * 100).toFixed(1)) : 100;

    return {
      slaPassRatePct: slaPassRatePct,
      totalOnTime: totalOnTime,
      totalBreached: totalBreached,
      breachList: breachList.sort((a, b) => b.delayHours - a.delayHours).slice(0, 10), // Top 10 breaches
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Calculates Delay Metrics (total stop hours, hold reason distribution).
   * 
   * @param {Object} [filters] - { forceRefresh }
   * @returns {Object} Delay hours, active holds, reasons breakdown.
   */
  function getDelayMetrics(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const stops = dataset.stops || [];

    let totalStoppedHours = 0;
    const reasonCounts = {};
    const reasonHours = {};

    Object.values(JPCBStatus.STOP_REASON).forEach(r => {
      reasonCounts[r] = 0;
      reasonHours[r] = 0;
    });

    const activeStops = stops.filter(s => s.status === 'ACTIVE_STOP' || !s.resolvedAt);

    stops.forEach(s => {
      const reason = String(s.stopReason || 'OTHER').toUpperCase();
      const hrs = Number(s.stoppedHours || Utils.calculateDurationHours(s.startAt || s.createdAt, s.resolvedAt || Utils.formatIsoDate()));
      
      totalStoppedHours += hrs;

      if (reasonCounts[reason] !== undefined) {
        reasonCounts[reason]++;
        reasonHours[reason] += hrs;
      } else {
        reasonCounts[reason] = 1;
        reasonHours[reason] = hrs;
      }
    });

    return {
      totalStoppedHours: Number(totalStoppedHours.toFixed(2)),
      activeHoldsCount: activeStops.length,
      reasonCounts: reasonCounts,
      reasonHours: reasonHours,
      activeHolds: activeStops.map(s => ({
        stopId: s.stopId,
        jobId: s.jobId,
        stopReason: s.stopReason,
        description: s.description,
        startAt: s.startAt,
        durationHours: Utils.calculateDurationHours(s.startAt, Utils.formatIsoDate())
      })),
      updatedAt: Utils.formatIsoDate()
    };
  }

  /**
   * Calculates Rework Metrics (QC failure rate, First-Pass Yield, stage rework count).
   * 
   * @param {Object} [filters] - { forceRefresh }
   * @returns {Object} FPY %, rework rate %, QC failure count, rework breakdown.
   */
  function getReworkMetrics(filters) {
    const opts = filters || {};
    const dataset = DashboardRepository.getDashboardDataset(opts.forceRefresh);
    const qcLogs = dataset.qcLogs || [];
    const jobs = dataset.jobs || [];

    const totalQC = qcLogs.length;
    const totalFailed = qcLogs.filter(q => q.qcStatus === JPCBStatus.QC_STATUS.FAILED || q.result === 'FAILED' || q.isPassed === false).length;
    const totalPassed = totalQC - totalFailed;

    const reworkRatePct = totalQC > 0 ? Number(((totalFailed / totalQC) * 100).toFixed(1)) : 0;
    const firstPassYieldPct = Number((100 - reworkRatePct).toFixed(1));

    // Rework count per stage
    const stageRework = {};
    Object.values(JPCBStatus.STAGES).forEach(s => { stageRework[s] = 0; });

    qcLogs.filter(q => q.qcStatus === JPCBStatus.QC_STATUS.FAILED || q.result === 'FAILED').forEach(q => {
      const stage = String(q.processCode || q.stageCode || JPCBStatus.STAGES.FINAL_QC).toUpperCase();
      if (stageRework[stage] !== undefined) {
        stageRework[stage]++;
      } else {
        stageRework[stage] = 1;
      }
    });

    return {
      totalQCInspections: totalQC,
      totalPassed: totalPassed,
      totalFailed: totalFailed,
      reworkRatePct: reworkRatePct,
      firstPassYieldPct: firstPassYieldPct,
      reworkByStage: stageRework,
      updatedAt: Utils.formatIsoDate()
    };
  }

  return {
    getAverageRepairTime: getAverageRepairTime,
    getWIPMetrics: getWIPMetrics,
    getUnitInMetrics: getUnitInMetrics,
    getUnitOutMetrics: getUnitOutMetrics,
    getVendorPerformanceMetrics: getVendorPerformanceMetrics,
    getSLAMetrics: getSLAMetrics,
    getDelayMetrics: getDelayMetrics,
    getReworkMetrics: getReworkMetrics
  };
})();
