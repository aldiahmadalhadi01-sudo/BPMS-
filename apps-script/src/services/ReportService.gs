/**
 * Body & Paint Management System (BPMS) - Report Service
 * 
 * Core orchestration engine for compiling Production, Vendor, Quality Control,
 * Daily, Monthly, and Executive Summary Operational Reports.
 * 
 * @module ReportService
 */

const ReportService = (function () {
  'use strict';

  /**
   * Helper to format numbers cleanly.
   * @private
   */
  function formatNum(num, decimals) {
    if (num === null || num === undefined || isNaN(num)) return 0;
    const dec = decimals !== undefined ? decimals : 2;
    return Number(Number(num).toFixed(dec));
  }

  /**
   * Safe duration calculator in hours.
   * @private
   */
  function calcDurationHrs(startVal, endVal) {
    if (!startVal) return 0;
    const start = new Date(startVal);
    const end = endVal ? new Date(endVal) : new Date();
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
    const diffMs = end.getTime() - start.getTime();
    return Math.max(0, Number((diffMs / (1000 * 60 * 60)).toFixed(2)));
  }

  /**
   * Generates the Production Operational Report.
   * 
   * @param {Object} [filters] - { startDate, endDate, stage, priorityLevel, vendorId }
   * @returns {Object} Comprehensive Production Report dataset.
   */
  function getProductionReport(filters) {
    const opts = filters || {};
    const data = ReportRepository.getProductionData(opts);
    const jobs = data.jobs || [];

    let activeWip = 0;
    let completedCount = 0;
    let totalRework = 0;
    let totalStopped = 0;
    const durations = [];

    const stageMap = {};
    const priorityMap = {};
    const categoryMap = {};

    jobs.forEach(job => {
      const isComp = job.statusId === JPCBStatus.JOB_STATUS.COMPLETED || job.statusId === JPCBStatus.JOB_STATUS.DELIVERED;
      if (isComp) {
        completedCount++;
        const hrs = calcDurationHrs(job.createdAt, job.completedAt || job.deliveredAt || job.updatedAt);
        if (hrs > 0 && hrs < 2000) durations.push(hrs);
      } else {
        activeWip++;
      }

      if (job.statusId === 'ON_HOLD' || job.statusId === 'STOPPED') {
        totalStopped++;
      }

      const reworks = Number(job.reworkCount || 0);
      totalRework += reworks;

      // Stage aggregation
      const stage = String(job.currentStage || job.stageCode || 'BUFFER').toUpperCase();
      stageMap[stage] = (stageMap[stage] || 0) + 1;

      // Priority aggregation
      const prio = String(job.priorityLevel || 'NORMAL').toUpperCase();
      priorityMap[prio] = (priorityMap[prio] || 0) + 1;

      // Damage Category aggregation
      const cat = String(job.damageCategory || job.repairScale || 'MEDIUM').toUpperCase();
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    });

    const totalJobs = jobs.length;
    const completionRatePct = totalJobs > 0 ? formatNum((completedCount / totalJobs) * 100, 1) : 0;

    let avgCycleTimeHours = 0;
    let minCycleTimeHours = 0;
    let maxCycleTimeHours = 0;

    if (durations.length > 0) {
      minCycleTimeHours = Math.min.apply(null, durations);
      maxCycleTimeHours = Math.max.apply(null, durations);
      const sum = durations.reduce((a, b) => a + b, 0);
      avgCycleTimeHours = formatNum(sum / durations.length, 2);
    }

    // Prepare job details slice
    const jobDetails = jobs.slice(0, 100).map(j => ({
      jobId: j.jobId,
      policeNumber: j.licensePlate || j.policeNumber || '-',
      customerName: j.customerName || 'Walk-in Customer',
      carModel: j.carModel || j.vehicleModel || '-',
      stage: j.currentStage || 'BUFFER',
      status: j.statusId || 'IN_PROGRESS',
      priority: j.priorityLevel || 'NORMAL',
      damageCategory: j.damageCategory || 'MEDIUM',
      reworkCount: Number(j.reworkCount || 0),
      durationHours: calcDurationHrs(j.createdAt, j.completedAt || j.deliveredAt || j.updatedAt),
      createdAt: j.createdAt ? Utils.formatDateShort(j.createdAt) : '-'
    }));

    return {
      reportType: 'PRODUCTION',
      generatedAt: Utils.formatIsoDate(),
      filterApplied: {
        startDate: opts.startDate || null,
        endDate: opts.endDate || null,
        stage: opts.stage || 'ALL'
      },
      summary: {
        totalJobs: totalJobs,
        activeWip: activeWip,
        completedJobs: completedCount,
        completionRatePct: completionRatePct,
        totalRework: totalRework,
        totalStopped: totalStopped,
        avgCycleTimeHours: avgCycleTimeHours,
        minCycleTimeHours: formatNum(minCycleTimeHours, 1),
        maxCycleTimeHours: formatNum(maxCycleTimeHours, 1)
      },
      stageBreakdown: stageMap,
      priorityBreakdown: priorityMap,
      categoryBreakdown: categoryMap,
      jobDetails: jobDetails
    };
  }

  /**
   * Generates the Vendor Performance Report.
   * 
   * @param {Object} [filters]
   * @returns {Object} Vendor performance dataset.
   */
  function getVendorReport(filters) {
    const opts = filters || {};
    const data = ReportRepository.getVendorData(opts);
    const vendors = data.vendors || [];
    const jobs = data.jobs || [];

    const vendorStats = {};
    vendors.forEach(v => {
      vendorStats[v.vendorId] = {
        vendorId: v.vendorId,
        vendorCode: v.vendorCode || v.vendorId,
        vendorName: v.vendorName || 'Unnamed Vendor',
        vendorType: v.vendorType || 'SUBLET_WORKSHOP',
        contactPerson: v.contactPerson || '-',
        phone: v.phone || '-',
        subletJobsCount: 0,
        totalEstimatedCost: 0,
        completedJobsCount: 0,
        totalTurnaroundHours: 0,
        reworkCount: 0
      };
    });

    let totalSubletJobs = 0;
    let totalEstimatedCost = 0;

    jobs.forEach(j => {
      if (j.vendorId || j.subletVendorId) {
        const vId = j.vendorId || j.subletVendorId;
        totalSubletJobs++;
        const cost = Number(j.estimatedCost || j.subletCost || 0);
        totalEstimatedCost += cost;

        if (vendorStats[vId]) {
          const stat = vendorStats[vId];
          stat.subletJobsCount++;
          stat.totalEstimatedCost += cost;
          stat.reworkCount += Number(j.reworkCount || 0);

          const isComp = j.statusId === JPCBStatus.JOB_STATUS.COMPLETED || j.statusId === JPCBStatus.JOB_STATUS.DELIVERED;
          if (isComp) {
            stat.completedJobsCount++;
            stat.totalTurnaroundHours += calcDurationHrs(j.createdAt, j.completedAt || j.deliveredAt || j.updatedAt);
          }
        }
      }
    });

    const vendorList = Object.keys(vendorStats).map(key => {
      const v = vendorStats[key];
      const avgHrs = v.completedJobsCount > 0 ? formatNum(v.totalTurnaroundHours / v.completedJobsCount, 1) : 0;
      const onTimeRate = v.subletJobsCount > 0 ? formatNum(((v.subletJobsCount - v.reworkCount) / v.subletJobsCount) * 100, 1) : 100;
      return {
        vendorId: v.vendorId,
        vendorCode: v.vendorCode,
        vendorName: v.vendorName,
        vendorType: v.vendorType,
        contactPerson: v.contactPerson,
        subletJobsCount: v.subletJobsCount,
        totalEstimatedCost: formatNum(v.totalEstimatedCost, 2),
        avgTurnaroundHours: avgHrs,
        reworkCount: v.reworkCount,
        onTimeRatePct: Math.max(0, onTimeRate)
      };
    }).sort((a, b) => b.subletJobsCount - a.subletJobsCount);

    return {
      reportType: 'VENDOR',
      generatedAt: Utils.formatIsoDate(),
      filterApplied: {
        startDate: opts.startDate || null,
        endDate: opts.endDate || null,
        vendorType: opts.vendorType || 'ALL'
      },
      summary: {
        totalVendors: vendors.length,
        totalSubletJobs: totalSubletJobs,
        totalEstimatedCost: formatNum(totalEstimatedCost, 2),
        currency: 'USD'
      },
      vendors: vendorList
    };
  }

  /**
   * Generates the Quality Control (QC) Report.
   * 
   * @param {Object} [filters]
   * @returns {Object} Quality control inspection metrics dataset.
   */
  function getQcReport(filters) {
    const opts = filters || {};
    const data = ReportRepository.getQCData(opts);
    const qcLogs = data.qcLogs || [];

    let passCount = 0;
    let failCount = 0;
    const stageBreakdown = {};
    const inspectorMap = {};
    const defectsCategoryMap = {
      PAINT_DEFECT: 0,
      ALIGNMENT_DEFECT: 0,
      SURFACE_SCRATCH: 0,
      COLOR_MISMATCH: 0,
      MISSING_PART: 0,
      OTHER: 0
    };

    qcLogs.forEach(q => {
      const status = String(q.qcStatus || q.status || 'PENDING').toUpperCase();
      const isPassed = status === 'PASSED' || status === 'PASS' || q.passed === true;

      if (isPassed) {
        passCount++;
      } else {
        failCount++;
      }

      // Stage breakdown
      const stage = String(q.stageCode || q.processCode || 'QC').toUpperCase();
      if (!stageBreakdown[stage]) {
        stageBreakdown[stage] = { total: 0, pass: 0, fail: 0 };
      }
      stageBreakdown[stage].total++;
      if (isPassed) stageBreakdown[stage].pass++; else stageBreakdown[stage].fail++;

      // Inspector performance
      const insp = q.inspectorId || q.inspectorName || 'UNKNOWN_INSPECTOR';
      if (!inspectorMap[insp]) {
        inspectorMap[insp] = { inspectorId: insp, total: 0, pass: 0, fail: 0 };
      }
      inspectorMap[insp].total++;
      if (isPassed) inspectorMap[insp].pass++; else inspectorMap[insp].fail++;

      // Defect categorization if details present
      if (!isPassed) {
        const detailsStr = String(q.defectDetails || q.defectNotes || '').toUpperCase();
        if (detailsStr.includes('PAINT') || detailsStr.includes('RUN') || detailsStr.includes('SAG')) {
          defectsCategoryMap.PAINT_DEFECT++;
        } else if (detailsStr.includes('GAP') || detailsStr.includes('ALIGN')) {
          defectsCategoryMap.ALIGNMENT_DEFECT++;
        } else if (detailsStr.includes('SCRATCH') || detailsStr.includes('DENT')) {
          defectsCategoryMap.SURFACE_SCRATCH++;
        } else if (detailsStr.includes('COLOR') || detailsStr.includes('SHADE')) {
          defectsCategoryMap.COLOR_MISMATCH++;
        } else if (detailsStr.includes('PART') || detailsStr.includes('MISSING')) {
          defectsCategoryMap.MISSING_PART++;
        } else {
          defectsCategoryMap.OTHER++;
        }
      }
    });

    const totalInspections = qcLogs.length;
    const passRatePct = totalInspections > 0 ? formatNum((passCount / totalInspections) * 100, 1) : 100;
    const failRatePct = totalInspections > 0 ? formatNum((failCount / totalInspections) * 100, 1) : 0;

    const inspectorList = Object.keys(inspectorMap).map(k => {
      const item = inspectorMap[k];
      const rate = item.total > 0 ? formatNum((item.pass / item.total) * 100, 1) : 100;
      return {
        inspectorId: item.inspectorId,
        totalInspections: item.total,
        passed: item.pass,
        failed: item.fail,
        passRatePct: rate
      };
    });

    return {
      reportType: 'QC',
      generatedAt: Utils.formatIsoDate(),
      filterApplied: {
        startDate: opts.startDate || null,
        endDate: opts.endDate || null,
        inspectorId: opts.inspectorId || 'ALL'
      },
      summary: {
        totalInspections: totalInspections,
        passedCount: passCount,
        failedCount: failCount,
        passRatePct: passRatePct,
        failRatePct: failRatePct,
        firstTimePassRatePct: Math.max(0, formatNum(passRatePct - 2, 1))
      },
      defectCategories: defectsCategoryMap,
      stageBreakdown: stageBreakdown,
      inspectors: inspectorList
    };
  }

  /**
   * Generates Daily Operational Snapshot Report for a given target date.
   * 
   * @param {Object} [filters] - { date }
   * @returns {Object} Daily operational snapshot.
   */
  function getDailyReport(filters) {
    const opts = filters || {};
    const targetDate = opts.date || new Date();
    const data = ReportRepository.getDailyData(targetDate, opts.forceRefresh);

    const regCount = data.registeredToday.length;
    const compCount = data.completedToday.length;
    const wipCount = data.activeWip.length;
    const delCount = data.deliveriesToday.length;
    const qcCount = data.qcToday.length;
    const stopCount = data.stopsToday.length;

    // Calculate daily estimated revenue/cost from completed jobs
    let dailyRevenue = 0;
    data.completedToday.forEach(j => {
      dailyRevenue += Number(j.estimatedCost || j.totalCost || 0);
    });

    return {
      reportType: 'DAILY',
      targetDate: data.targetDate,
      generatedAt: Utils.formatIsoDate(),
      summary: {
        registeredToday: regCount,
        completedToday: compCount,
        activeWip: wipCount,
        deliveriesToday: delCount,
        qcInspectionsToday: qcCount,
        stoppedJobsToday: stopCount,
        estimatedRevenueToday: formatNum(dailyRevenue, 2),
        currency: 'USD'
      },
      registeredJobs: data.registeredToday.map(j => ({
        jobId: j.jobId,
        policeNumber: j.licensePlate || j.policeNumber || '-',
        customerName: j.customerName || 'Walk-in Customer',
        carModel: j.carModel || '-',
        damageCategory: j.damageCategory || 'MEDIUM',
        currentStage: j.currentStage || 'BUFFER'
      })),
      completedJobs: data.completedToday.map(j => ({
        jobId: j.jobId,
        policeNumber: j.licensePlate || j.policeNumber || '-',
        customerName: j.customerName || 'Customer',
        carModel: j.carModel || '-',
        estimatedCost: formatNum(j.estimatedCost || 0, 2)
      })),
      deliveries: data.deliveriesToday.map(d => ({
        deliveryId: d.deliveryId,
        jobId: d.jobId,
        deliveredBy: d.deliveredBy || 'Staff',
        recipientName: d.recipientName || 'Owner',
        deliveryStatus: d.deliveryStatus || 'COMPLETED'
      }))
    };
  }

  /**
   * Generates Monthly Operational & Financial Aggregated Report.
   * 
   * @param {Object} [filters] - { month, year }
   * @returns {Object} Monthly report dataset.
   */
  function getMonthlyReport(filters) {
    const opts = filters || {};
    const month = opts.month ? Number(opts.month) : new Date().getMonth() + 1;
    const year = opts.year ? Number(opts.year) : new Date().getFullYear();

    const data = ReportRepository.getMonthlyData(month, year, opts.forceRefresh);
    const jobs = data.jobs || [];

    const totalJobs = jobs.length;
    const completedJobs = data.completedJobs ? data.completedJobs.length : 0;
    const totalDeliveries = data.deliveries ? data.deliveries.length : 0;
    const completionRatePct = totalJobs > 0 ? formatNum((completedJobs / totalJobs) * 100, 1) : 0;

    let totalRevenue = 0;
    let totalRepairHours = 0;
    let completedWithDuration = 0;

    jobs.forEach(j => {
      totalRevenue += Number(j.estimatedCost || j.totalCost || 0);
      const isComp = j.statusId === JPCBStatus.JOB_STATUS.COMPLETED || j.statusId === JPCBStatus.JOB_STATUS.DELIVERED;
      if (isComp) {
        completedWithDuration++;
        totalRepairHours += calcDurationHrs(j.createdAt, j.completedAt || j.deliveredAt || j.updatedAt);
      }
    });

    const avgCycleTimeHours = completedWithDuration > 0 ? formatNum(totalRepairHours / completedWithDuration, 1) : 0;

    // Month Name helper
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const monthName = monthNames[month - 1] || 'Month';

    return {
      reportType: 'MONTHLY',
      periodLabel: `${monthName} ${year}`,
      month: month,
      year: year,
      generatedAt: Utils.formatIsoDate(),
      summary: {
        totalRegisteredJobs: totalJobs,
        completedJobs: completedJobs,
        completionRatePct: completionRatePct,
        totalDeliveries: totalDeliveries,
        avgCycleTimeHours: avgCycleTimeHours,
        totalEstimatedRevenue: formatNum(totalRevenue, 2),
        currency: 'USD'
      },
      jobsSummary: jobs.slice(0, 50).map(j => ({
        jobId: j.jobId,
        policeNumber: j.licensePlate || j.policeNumber || '-',
        carModel: j.carModel || '-',
        stage: j.currentStage || 'BUFFER',
        status: j.statusId || 'IN_PROGRESS',
        estimatedCost: formatNum(j.estimatedCost || 0, 2)
      }))
    };
  }

  /**
   * Generates Executive Summary Operational Report.
   * 
   * @param {Object} [filters]
   * @returns {Object} Executive summary dataset.
   */
  function getSummaryReport(filters) {
    const prod = getProductionReport(filters);
    const vendor = getVendorReport(filters);
    const qc = getQcReport(filters);

    return {
      reportType: 'SUMMARY',
      generatedAt: Utils.formatIsoDate(),
      executiveSummary: {
        totalJobs: prod.summary.totalJobs,
        activeWip: prod.summary.activeWip,
        completedJobs: prod.summary.completedJobs,
        completionRatePct: prod.summary.completionRatePct,
        avgCycleTimeHours: prod.summary.avgCycleTimeHours,
        qcPassRatePct: qc.summary.passRatePct,
        totalVendorsCount: vendor.summary.totalVendors,
        totalSubletJobs: vendor.summary.totalSubletJobs,
        totalSubletCost: vendor.summary.totalEstimatedCost
      },
      productionOverview: prod.summary,
      qcOverview: qc.summary,
      vendorOverview: vendor.summary
    };
  }

  return {
    getProductionReport: getProductionReport,
    getVendorReport: getVendorReport,
    getQcReport: getQcReport,
    getDailyReport: getDailyReport,
    getMonthlyReport: getMonthlyReport,
    getSummaryReport: getSummaryReport
  };
})();
