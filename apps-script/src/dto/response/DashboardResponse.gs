/**
 * Body & Paint Management System (BPMS) - DashboardResponse DTO
 * 
 * Standardized Response DTO for executive and operational Dashboard endpoints.
 * 
 * @module DashboardResponse
 */

const DashboardResponse = (function () {
  'use strict';

  function create(raw) {
    const data = raw || {};

    const instance = {
      summary: Object.freeze({
        totalActiveJobs: Number(data.totalActiveJobs || 0),
        totalCompletedJobs: Number(data.totalCompletedJobs || 0),
        slaBreachedCount: Number(data.slaBreachedCount || 0),
        onHoldCount: Number(data.onHoldCount || 0),
        qcPendingCount: Number(data.qcPendingCount || 0)
      }),
      stageDistribution: Array.isArray(data.stageDistribution) ? Object.freeze(data.stageDistribution) : Object.freeze([]),
      vendorPerformance: Array.isArray(data.vendorPerformance) ? Object.freeze(data.vendorPerformance) : Object.freeze([]),
      recentActivities: Array.isArray(data.recentActivities) ? Object.freeze(data.recentActivities) : Object.freeze([]),
      generatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
    };

    return Object.freeze(instance);
  }

  return {
    create: create,
    fromRaw: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DashboardResponse;
}
