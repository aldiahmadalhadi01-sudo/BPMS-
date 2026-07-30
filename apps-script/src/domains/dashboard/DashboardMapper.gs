/**
 * Body & Paint Management System (BPMS) - DashboardMapper
 * 
 * Maps raw KPI/aggregation calculations to DashboardResponse DTO.
 * 
 * @module DashboardMapper
 */

const DashboardMapper = (function () {
  'use strict';

  function mapToResponse(rawAggregations) {
    if (typeof DashboardResponse === 'undefined') throw new Error('DashboardResponse required');
    return DashboardResponse.create(rawAggregations);
  }

  return {
    mapToResponse: mapToResponse
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DashboardMapper;
}
