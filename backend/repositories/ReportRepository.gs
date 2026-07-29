/**
 * Body & Paint Management System (BPMS) - Report Repository
 * 
 * High-performance, batch-reading data access repository for reporting & analytics.
 * Optimizes Google Spreadsheet API I/O by executing bulk dataset fetches and utilizing
 * CacheService to deliver rapid query execution across multi-sheet joins.
 * 
 * @module ReportRepository
 */

const ReportRepository = (function () {
  'use strict';

  const CACHE_PREFIX = 'bpms_report_repo_';
  const CACHE_TTL_SECONDS = 300; // 5 minutes cache for report raw datasets

  /**
   * Safe JSON parse wrapper with fallback.
   * @private
   */
  function parseJsonSafely(str) {
    if (!str) return null;
    try {
      return JSON.parse(str);
    } catch (e) {
      return null;
    }
  }

  /**
   * Safely stringifies object for cache.
   * @private
   */
  function stringifySafely(obj) {
    try {
      return JSON.stringify(obj);
    } catch (e) {
      return null;
    }
  }

  /**
   * Clears report repository cache.
   */
  function clearCache() {
    try {
      const cache = CacheService.getScriptCache();
      cache.removeAll([
        CACHE_PREFIX + 'full_raw_dataset'
      ]);
      Logger.info('[ReportRepository] Report repository cache cleared');
    } catch (err) {
      Logger.warn(`[ReportRepository] Cache clear error: ${err.message}`);
    }
  }

  /**
   * Reads all operational tables in a single batch read operation.
   * 
   * @param {boolean} [forceRefresh=false]
   * @returns {Object} Batch loaded dataset { jobs, processes, stops, qcLogs, deliveries, vendors, stalls }
   */
  function getRawDataset(forceRefresh) {
    const cacheKey = CACHE_PREFIX + 'full_raw_dataset';
    const cache = CacheService.getScriptCache();

    if (!forceRefresh) {
      try {
        const cached = cache.get(cacheKey);
        if (cached) {
          const parsed = parseJsonSafely(cached);
          if (parsed && typeof parsed === 'object') {
            return parsed;
          }
        }
      } catch (err) {
        Logger.warn(`[ReportRepository] Cache read exception: ${err.message}`);
      }
    }

    // Leverage DashboardRepository unified batch pull or direct BaseRepository batch reads
    let dataset;
    if (typeof DashboardRepository !== 'undefined' && typeof DashboardRepository.getDashboardDataset === 'function') {
      dataset = DashboardRepository.getDashboardDataset(forceRefresh);
    } else {
      const headerRepo = BaseRepository.create(Config.SHEETS.JOB_HEADER, 'jobId');
      const processRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS, 'jobProcessId');
      const stopRepo = BaseRepository.create(Config.SHEETS.JOB_STOP, 'stopId');
      const qcRepo = BaseRepository.create(Config.SHEETS.JOB_QC, 'qcId');
      const deliveryRepo = BaseRepository.create(Config.SHEETS.DELIVERY, 'deliveryId');
      const vendorRepo = BaseRepository.create(Config.SHEETS.MASTER_VENDOR, 'vendorId');
      const stallRepo = BaseRepository.create(Config.SHEETS.MASTER_STALL, 'stallId');

      dataset = {
        jobs: headerRepo.readAll(forceRefresh),
        processes: processRepo.readAll(forceRefresh),
        stops: stopRepo.readAll(forceRefresh),
        qcLogs: qcRepo.readAll(forceRefresh),
        deliveries: deliveryRepo.readAll(forceRefresh),
        vendors: vendorRepo.readAll(forceRefresh),
        stalls: stallRepo.readAll(forceRefresh),
        fetchedAt: Utils.formatIsoDate()
      };
    }

    // Write cache if within GAS Cache limit
    try {
      const json = stringifySafely(dataset);
      if (json && json.length < 100000) {
        cache.put(cacheKey, json, CACHE_TTL_SECONDS);
      }
    } catch (e) {
      Logger.warn(`[ReportRepository] Cache write failed: ${e.message}`);
    }

    return dataset;
  }

  /**
   * Helper to normalize date object or string to Date instance.
   * @private
   */
  function toDate(val) {
    if (!val) return null;
    if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
  }

  /**
   * Filters an array of entities by date range on specified date field.
   * 
   * @param {Array<Object>} records - Array of data records.
   * @param {string|Date} [startDate] - Start boundary.
   * @param {string|Date} [endDate] - End boundary.
   * @param {string} [dateField='createdAt'] - Header date property name.
   * @returns {Array<Object>} Filtered array.
   */
  function filterByDateRange(records, startDate, endDate, dateField) {
    if (!records || !Array.isArray(records)) return [];
    const field = dateField || 'createdAt';
    const start = toDate(startDate);
    const end = toDate(endDate);

    if (start) start.setHours(0, 0, 0, 0);
    if (end) end.setHours(23, 59, 59, 999);

    return records.filter(item => {
      if (!item) return false;
      const rawDate = item[field] || item.registrationDate || item.createdAt;
      const itemDt = toDate(rawDate);
      if (!itemDt) return false;

      if (start && itemDt < start) return false;
      if (end && itemDt > end) return false;
      return true;
    });
  }

  /**
   * Retrieves production dataset filtered by date range, stage, priority, and vendor.
   * 
   * @param {Object} [filters]
   * @returns {Object} Filtered production data slice.
   */
  function getProductionData(filters) {
    const opts = filters || {};
    const dataset = getRawDataset(opts.forceRefresh);
    let jobs = dataset.jobs || [];

    if (!opts.includeDeleted) {
      jobs = jobs.filter(j => j.isDeleted !== true && j.isDeleted !== 'TRUE');
    }

    if (opts.startDate || opts.endDate) {
      jobs = filterByDateRange(jobs, opts.startDate, opts.endDate, 'createdAt');
    }

    if (opts.stage) {
      const stageClean = String(opts.stage).toUpperCase();
      jobs = jobs.filter(j => String(j.currentStage || j.stageCode).toUpperCase() === stageClean);
    }

    if (opts.statusId) {
      const statusClean = String(opts.statusId).toUpperCase();
      jobs = jobs.filter(j => String(j.statusId).toUpperCase() === statusClean);
    }

    if (opts.vendorId) {
      jobs = jobs.filter(j => j.vendorId == opts.vendorId || j.subletVendorId == opts.vendorId);
    }

    return {
      jobs: jobs,
      processes: dataset.processes || [],
      stops: dataset.stops || [],
      stalls: dataset.stalls || [],
      totalCount: jobs.length
    };
  }

  /**
   * Retrieves vendor master records and associated sublet job orders.
   * 
   * @param {Object} [filters]
   * @returns {Object} Filtered vendor dataset.
   */
  function getVendorData(filters) {
    const opts = filters || {};
    const dataset = getRawDataset(opts.forceRefresh);
    let vendors = dataset.vendors || [];
    let jobs = dataset.jobs || [];

    if (!opts.includeDeleted) {
      vendors = vendors.filter(v => v.isDeleted !== true && v.status !== 'INACTIVE');
      jobs = jobs.filter(j => j.isDeleted !== true && j.isDeleted !== 'TRUE');
    }

    if (opts.vendorType) {
      const typeClean = String(opts.vendorType).toUpperCase();
      vendors = vendors.filter(v => String(v.vendorType).toUpperCase() === typeClean);
    }

    if (opts.vendorId) {
      vendors = vendors.filter(v => v.vendorId == opts.vendorId || v.vendorCode == opts.vendorId);
    }

    if (opts.startDate || opts.endDate) {
      jobs = filterByDateRange(jobs, opts.startDate, opts.endDate, 'createdAt');
    }

    return {
      vendors: vendors,
      jobs: jobs,
      totalVendors: vendors.length
    };
  }

  /**
   * Retrieves Quality Control inspection records and process logs.
   * 
   * @param {Object} [filters]
   * @returns {Object} Filtered QC dataset.
   */
  function getQCData(filters) {
    const opts = filters || {};
    const dataset = getRawDataset(opts.forceRefresh);
    let qcLogs = dataset.qcLogs || [];
    let processes = dataset.processes || [];
    let jobs = dataset.jobs || [];

    if (opts.startDate || opts.endDate) {
      qcLogs = filterByDateRange(qcLogs, opts.startDate, opts.endDate, 'qcInspectedAt');
    }

    if (opts.inspectorId) {
      qcLogs = qcLogs.filter(q => q.inspectorId == opts.inspectorId);
    }

    if (opts.stage) {
      const stageClean = String(opts.stage).toUpperCase();
      qcLogs = qcLogs.filter(q => String(q.stageCode || q.processCode).toUpperCase() === stageClean);
    }

    if (opts.status) {
      const statusClean = String(opts.status).toUpperCase();
      qcLogs = qcLogs.filter(q => String(q.qcStatus || q.status).toUpperCase() === statusClean);
    }

    return {
      qcLogs: qcLogs,
      processes: processes,
      jobs: jobs,
      totalInspections: qcLogs.length
    };
  }

  /**
   * Retrieves snapshot data for a specific date (Daily Report).
   * 
   * @param {string|Date} targetDate 
   * @param {boolean} [forceRefresh=false]
   * @returns {Object} Daily dataset slice.
   */
  function getDailyData(targetDate, forceRefresh) {
    const dt = toDate(targetDate) || new Date();
    const dateStr = Utils.formatDateShort(dt);

    const dataset = getRawDataset(forceRefresh);

    const registeredToday = (dataset.jobs || []).filter(j => {
      const jDt = toDate(j.createdAt || j.registrationDate);
      return jDt && Utils.formatDateShort(jDt) === dateStr;
    });

    const completedToday = (dataset.jobs || []).filter(j => {
      const compDt = toDate(j.completedAt || j.deliveredAt || j.updatedAt);
      const isCompStatus = j.statusId === JPCBStatus.JOB_STATUS.COMPLETED || j.statusId === JPCBStatus.JOB_STATUS.DELIVERED;
      return isCompStatus && compDt && Utils.formatDateShort(compDt) === dateStr;
    });

    const activeWip = (dataset.jobs || []).filter(j => {
      const isCompStatus = j.statusId === JPCBStatus.JOB_STATUS.COMPLETED || j.statusId === JPCBStatus.JOB_STATUS.DELIVERED;
      return !isCompStatus && j.isDeleted !== true;
    });

    const deliveriesToday = (dataset.deliveries || []).filter(d => {
      const dDt = toDate(d.deliveryDate || d.createdAt);
      return dDt && Utils.formatDateShort(dDt) === dateStr;
    });

    const qcToday = (dataset.qcLogs || []).filter(q => {
      const qDt = toDate(q.qcInspectedAt || q.createdAt);
      return qDt && Utils.formatDateShort(qDt) === dateStr;
    });

    const stopsToday = (dataset.stops || []).filter(s => {
      const sDt = toDate(s.stoppedAt || s.createdAt);
      return sDt && Utils.formatDateShort(sDt) === dateStr;
    });

    return {
      targetDate: dateStr,
      registeredToday: registeredToday,
      completedToday: completedToday,
      activeWip: activeWip,
      deliveriesToday: deliveriesToday,
      qcToday: qcToday,
      stopsToday: stopsToday
    };
  }

  /**
   * Retrieves monthly aggregated data for specified month and year.
   * 
   * @param {number} month - 1 to 12
   * @param {number} year - e.g. 2026
   * @param {boolean} [forceRefresh=false]
   * @returns {Object} Monthly dataset slice.
   */
  function getMonthlyData(month, year, forceRefresh) {
    const targetMonth = month ? Number(month) - 1 : new Date().getMonth(); // 0-based
    const targetYear = year ? Number(year) : new Date().getFullYear();

    const dataset = getRawDataset(forceRefresh);

    const monthJobs = (dataset.jobs || []).filter(j => {
      const jDt = toDate(j.createdAt || j.registrationDate);
      return jDt && jDt.getMonth() === targetMonth && jDt.getFullYear() === targetYear;
    });

    const monthCompleted = monthJobs.filter(j => {
      return j.statusId === JPCBStatus.JOB_STATUS.COMPLETED || j.statusId === JPCBStatus.JOB_STATUS.DELIVERED;
    });

    const monthDeliveries = (dataset.deliveries || []).filter(d => {
      const dDt = toDate(d.deliveryDate || d.createdAt);
      return dDt && dDt.getMonth() === targetMonth && dDt.getFullYear() === targetYear;
    });

    const monthQc = (dataset.qcLogs || []).filter(q => {
      const qDt = toDate(q.qcInspectedAt || q.createdAt);
      return qDt && qDt.getMonth() === targetMonth && qDt.getFullYear() === targetYear;
    });

    return {
      month: targetMonth + 1,
      year: targetYear,
      jobs: monthJobs,
      completedJobs: monthCompleted,
      deliveries: monthDeliveries,
      qcLogs: monthQc
    };
  }

  return {
    clearCache: clearCache,
    getRawDataset: getRawDataset,
    filterByDateRange: filterByDateRange,
    getProductionData: getProductionData,
    getVendorData: getVendorData,
    getQCData: getQCData,
    getDailyData: getDailyData,
    getMonthlyData: getMonthlyData
  };
})();
