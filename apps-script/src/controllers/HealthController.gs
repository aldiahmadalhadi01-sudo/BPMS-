/**
 * Body & Paint Management System (BPMS) - Health Controller
 * 
 * Handles system health diagnostics, readiness probes, and latency checks.
 * 
 * @module HealthController
 */

const HealthController = (function () {
  'use strict';

  /**
   * GET /health or action=health
   * Returns complete system status and subsystem health report.
   * 
   * @param {Object} req - Normalized Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getHealth(req) {
    return BaseController.logExecution('HealthController.getHealth', function () {
      const status = HealthService.getSystemStatus();
      return BaseController.success(status, 'System health report generated successfully');
    });
  }

  /**
   * GET /health/ping or action=ping
   * Lightweight ping-pong endpoint for load balancer / availability probes.
   * 
   * @param {Object} req - Normalized Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function ping(req) {
    return BaseController.logExecution('HealthController.ping', function () {
      const pingResult = HealthService.ping();
      return BaseController.success(pingResult, 'Pong');
    });
  }

  return {
    getHealth: getHealth,
    ping: ping
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = HealthController;
}
