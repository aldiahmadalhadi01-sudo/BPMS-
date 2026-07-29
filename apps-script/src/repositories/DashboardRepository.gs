/**
 * Body & Paint Management System (BPMS) - Dashboard Repository
 * 
 * Provides high-performance, cached data access across BPMS database sheets
 * (JOB_HEADER, JOB_PROCESS, JOB_STOP, JOB_QC, DELIVERY, MASTER_VENDOR, MASTER_STALL)
 * for real-time dashboards and analytics. Uses CacheService to minimize Spreadsheet I/O reads.
 * 
 * @module DashboardRepository
 */

const DashboardRepository = (function () {
  'use strict';

  const CACHE_PREFIX = 'bpms_dash_repo_';
  const CACHE_TTL_SECONDS = 180; // 3 minutes cache for real-time dashboards

  const headerRepo = BaseRepository.create(Config.SHEETS.JOB_HEADER, 'jobId');
  const processRepo = BaseRepository.create(Config.SHEETS.JOB_PROCESS, 'jobProcessId');
  const stopRepo = BaseRepository.create(Config.SHEETS.JOB_STOP, 'stopId');
  const qcRepo = BaseRepository.create(Config.SHEETS.JOB_QC, 'qcId');
  const deliveryRepo = BaseRepository.create(Config.SHEETS.DELIVERY, 'deliveryId');
  const vendorRepo = BaseRepository.create(Config.SHEETS.MASTER_VENDOR, 'vendorId');
  const stallRepo = BaseRepository.create(Config.SHEETS.MASTER_STALL, 'stallId');

  /**
   * Retrieves value from CacheService or executes provider function on miss.
   * @private
   * @param {string} key - Cache subkey
   * @param {Function} fetcher - Data provider function
   * @param {boolean} [forceRefresh=false]
   * @returns {Object|Array}
   */
  function getCachedOrFetch(key, fetcher, forceRefresh) {
    const cacheKey = CACHE_PREFIX + key;
    const cache = CacheService.getScriptCache();

    if (!forceRefresh) {
      try {
        const cachedStr = cache.get(cacheKey);
        if (cachedStr) {
          const parsed = Utils.safeJsonParse(cachedStr, null);
          if (parsed !== null) {
            return parsed;
          }
        }
      } catch (err) {
        Logger.warn(`[DashboardRepository] Cache read exception for key '${key}': ${err.message}`);
      }
    }

    const freshData = fetcher();
    try {
      if (freshData !== undefined && freshData !== null) {
        const jsonStr = JSON.stringify(freshData);
        if (jsonStr.length < 100000) { // CacheService limit per item
          cache.put(cacheKey, jsonStr, CACHE_TTL_SECONDS);
        }
      }
    } catch (err) {
      Logger.warn(`[DashboardRepository] Cache write exception for key '${key}': ${err.message}`);
    }

    return freshData;
  }

  /**
   * Clears all dashboard repository cache keys.
   */
  function clearCache() {
    try {
      const cache = CacheService.getScriptCache();
      const keys = [
        'all_jobs',
        'all_processes',
        'all_stops',
        'all_qc_logs',
        'all_deliveries',
        'all_vendors',
        'all_stalls',
        'full_dataset'
      ].map(k => CACHE_PREFIX + k);

      cache.removeAll(keys);
      Logger.info('[DashboardRepository] Dashboard repository cache cleared successfully');
    } catch (err) {
      Logger.error(`[DashboardRepository] Error clearing cache: ${err.message}`);
    }
  }

  /**
   * Reads all Job Headers.
   * @param {boolean} [forceRefresh=false]
   * @returns {Array<Object>}
   */
  function getAllJobs(forceRefresh) {
    return getCachedOrFetch('all_jobs', function () {
      return headerRepo.readAll(forceRefresh);
    }, forceRefresh);
  }

  /**
   * Reads all Job Process records.
   * @param {boolean} [forceRefresh=false]
   * @returns {Array<Object>}
   */
  function getAllProcesses(forceRefresh) {
    return getCachedOrFetch('all_processes', function () {
      return processRepo.readAll(forceRefresh);
    }, forceRefresh);
  }

  /**
   * Reads all Job Stop / Hold records.
   * @param {boolean} [forceRefresh=false]
   * @returns {Array<Object>}
   */
  function getAllStops(forceRefresh) {
    return getCachedOrFetch('all_stops', function () {
      return stopRepo.readAll(forceRefresh);
    }, forceRefresh);
  }

  /**
   * Reads all QC Inspection Logs.
   * @param {boolean} [forceRefresh=false]
   * @returns {Array<Object>}
   */
  function getAllQCLogs(forceRefresh) {
    return getCachedOrFetch('all_qc_logs', function () {
      return qcRepo.readAll(forceRefresh);
    }, forceRefresh);
  }

  /**
   * Reads all Vehicle Delivery records.
   * @param {boolean} [forceRefresh=false]
   * @returns {Array<Object>}
   */
  function getAllDeliveries(forceRefresh) {
    return getCachedOrFetch('all_deliveries', function () {
      return deliveryRepo.readAll(forceRefresh);
    }, forceRefresh);
  }

  /**
   * Reads all Vendor master records.
   * @param {boolean} [forceRefresh=false]
   * @returns {Array<Object>}
   */
  function getAllVendors(forceRefresh) {
    return getCachedOrFetch('all_vendors', function () {
      return vendorRepo.readAll(forceRefresh);
    }, forceRefresh);
  }

  /**
   * Reads all Stall master records.
   * @param {boolean} [forceRefresh=false]
   * @returns {Array<Object>}
   */
  function getAllStalls(forceRefresh) {
    return getCachedOrFetch('all_stalls', function () {
      return stallRepo.readAll(forceRefresh);
    }, forceRefresh);
  }

  /**
   * Unified dataset pull for fast multi-dimensional analytics.
   * Pulls all core tables in a single aggregated structure.
   * 
   * @param {boolean} [forceRefresh=false]
   * @returns {Object} { jobs, processes, stops, qcLogs, deliveries, vendors, stalls }
   */
  function getDashboardDataset(forceRefresh) {
    return getCachedOrFetch('full_dataset', function () {
      return {
        jobs: headerRepo.readAll(forceRefresh),
        processes: processRepo.readAll(forceRefresh),
        stops: stopRepo.readAll(forceRefresh),
        qcLogs: qcRepo.readAll(forceRefresh),
        deliveries: deliveryRepo.readAll(forceRefresh),
        vendors: vendorRepo.readAll(forceRefresh),
        stalls: stallRepo.readAll(forceRefresh),
        fetchedAt: Utils.formatIsoDate()
      };
    }, forceRefresh);
  }

  return {
    clearCache: clearCache,
    getAllJobs: getAllJobs,
    getAllProcesses: getAllProcesses,
    getAllStops: getAllStops,
    getAllQCLogs: getAllQCLogs,
    getAllDeliveries: getAllDeliveries,
    getAllVendors: getAllVendors,
    getAllStalls: getAllStalls,
    getDashboardDataset: getDashboardDataset
  };
})();
