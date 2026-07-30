/**
 * Body & Paint Management System (BPMS) - Dashboard Repository
 * 
 * Provides high-performance, cached data access across BPMS database sheets
 * (JOB_HEADER, JOB_PROCESS, JOB_STOP, JOB_QC, DELIVERY, MASTER_VENDOR, MASTER_STALL)
 * for real-time dashboards and analytics. Uses CacheRepository to minimize Spreadsheet I/O reads.
 * Extends BaseRepository with domain-specific Dashboard operations.
 * 
 * @module DashboardRepository
 */

const DashboardRepository = (function () {
  'use strict';

  const sheets = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS : {
    JOB_HEADER: 'JOB_HEADER',
    JOB_PROCESS: 'JOB_PROCESS',
    JOB_STOP: 'JOB_STOP',
    JOB_QC: 'JOB_QC',
    DELIVERY: 'DELIVERY',
    MASTER_VENDOR: 'MASTER_VENDOR',
    MASTER_STALL: 'MASTER_STALL'
  };

  const ttlAnalytics = typeof RepositoryConstants !== 'undefined'
    ? RepositoryConstants.CACHE_TTL.ANALYTICS
    : 180;

  const headerRepo = BaseRepository.create(sheets.JOB_HEADER, 'jobId', { cacheTtlSeconds: ttlAnalytics });
  const processRepo = BaseRepository.create(sheets.JOB_PROCESS, 'jobProcessId', { cacheTtlSeconds: ttlAnalytics });
  const stopRepo = BaseRepository.create(sheets.JOB_STOP, 'stopId', { cacheTtlSeconds: ttlAnalytics });
  const qcRepo = BaseRepository.create(sheets.JOB_QC, 'qcId', { cacheTtlSeconds: ttlAnalytics });
  const deliveryRepo = BaseRepository.create(sheets.DELIVERY, 'deliveryId', { cacheTtlSeconds: ttlAnalytics });
  const vendorRepo = BaseRepository.create(sheets.MASTER_VENDOR, 'vendorId', { cacheTtlSeconds: ttlAnalytics });
  const stallRepo = BaseRepository.create(sheets.MASTER_STALL, 'stallId', { cacheTtlSeconds: ttlAnalytics });

  /**
   * Retrieves value from CacheRepository or executes provider function on miss.
   * @private
   */
  function getCachedOrFetch(key, fetcher, forceRefresh) {
    const cacheKey = `bpms_dash_repo_${key}`;
    if (!forceRefresh) {
      const cached = typeof CacheRepository !== 'undefined' && CacheRepository.get ? CacheRepository.get(cacheKey) : null;
      if (cached !== null && cached !== undefined) return cached;
    }

    const freshData = fetcher();
    if (freshData !== undefined && freshData !== null) {
      if (typeof CacheRepository !== 'undefined' && CacheRepository.put) {
        CacheRepository.put(cacheKey, freshData, ttlAnalytics);
      }
    }
    return freshData;
  }

  /**
   * Clears all dashboard repository cache keys.
   */
  function clearCache() {
    const keys = [
      'all_jobs', 'all_processes', 'all_stops', 'all_qc_logs',
      'all_deliveries', 'all_vendors', 'all_stalls', 'full_dataset'
    ].map(k => `bpms_dash_repo_${k}`);

    if (typeof CacheRepository !== 'undefined' && CacheRepository.removeAll) {
      CacheRepository.removeAll(keys);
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
        fetchedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DashboardRepository;
}
