/**
 * Body & Paint Management System (BPMS) - System & Auth Router
 * 
 * Registers Core System, Health Diagnostics, Auth, and Master Data API routes
 * delegating to HealthController, AuthController, and MasterController.
 * 
 * @module SystemRouter
 */

const SystemRouter = (function () {
  'use strict';

  function init() {
    // 1. Health Diagnostics
    Router.get('health', HealthController.getHealth);
    Router.get('ping', HealthController.ping);
    Router.post('ping', HealthController.ping);

    // 2. Authentication & Authorization
    Router.post('auth/login', AuthController.login);
    Router.get('auth/verify', AuthController.verify);
    Router.post('auth/verify', AuthController.verify);
    Router.post('auth/logout', AuthController.logout);

    // 3. Master Datasets & Query
    Router.get('master/data', MasterController.getAllMasterData);
    Router.get('master/all', MasterController.getAllMasterData);
    Router.get('query', MasterController.querySheet);
    Router.get('master/stages', MasterController.getStages);
    Router.get('master/vendors', MasterController.getVendors);
    Router.get('master/users', MasterController.getUsers);

    Logger.info('[SystemRouter] Successfully registered System, Auth, and Master routes');
  }

  // Auto-initialize routes on script load
  init();

  return {
    init: init
  };
})();
