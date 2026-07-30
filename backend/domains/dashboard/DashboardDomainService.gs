/**
 * Body & Paint Management System (BPMS) - DashboardDomainService
 * 
 * Domain Service aggregating cross-module executive metrics, stage loads, and SLAs.
 * 
 * @module DashboardDomainService
 */

const DashboardDomainService = (function () {
  'use strict';

  function getDashboardData() {
    let summary = {
      totalActiveJobs: 0,
      totalCompletedJobs: 0,
      slaBreachedCount: 0,
      onHoldCount: 0,
      qcPendingCount: 0
    };

    let stageDistribution = [];
    let vendorPerformance = [];
    let recentActivities = [];

    if (typeof DashboardRepository !== 'undefined' && DashboardRepository.getExecutiveSummary) {
      const exec = DashboardRepository.getExecutiveSummary();
      if (exec) {
        summary = Object.assign(summary, exec.summary || exec);
        stageDistribution = exec.stageDistribution || [];
        vendorPerformance = exec.vendorPerformance || [];
        recentActivities = exec.recentActivities || [];
      }
    } else if (typeof JobDomainService !== 'undefined') {
      const activeJobs = JobDomainService.getActiveJobs();
      summary.totalActiveJobs = activeJobs.length;
      summary.slaBreachedCount = activeJobs.filter(j => j.isSlaBreached).length;
      summary.onHoldCount = activeJobs.filter(j => j.isStopped).length;
    }

    const payload = {
      totalActiveJobs: summary.totalActiveJobs,
      totalCompletedJobs: summary.totalCompletedJobs,
      slaBreachedCount: summary.slaBreachedCount,
      onHoldCount: summary.onHoldCount,
      qcPendingCount: summary.qcPendingCount,
      stageDistribution: stageDistribution,
      vendorPerformance: vendorPerformance,
      recentActivities: recentActivities
    };

    if (typeof DashboardMapper !== 'undefined') {
      return DashboardMapper.mapToResponse(payload);
    }

    return DashboardResponse.create(payload);
  }

  return {
    getDashboardData: getDashboardData
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DashboardDomainService;
}
