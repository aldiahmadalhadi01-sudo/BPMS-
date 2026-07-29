/**
 * Body & Paint Management System (BPMS) - Master Data Controller
 * 
 * Handles lookup datasets, system master parameters, stage codes, vendors, and raw sheet querying.
 * 
 * @module MasterController
 */

const MasterController = (function () {
  'use strict';

  /**
   * GET /master/data or action=master/data
   * Returns complete master reference dataset for frontend dropdowns & lookup caches.
   * 
   * @param {Object} req - Normalized Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getAllMasterData(req) {
    return BaseController.logExecution('MasterController.getAllMasterData', function () {
      let masterData = {};
      
      if (typeof ProductionService !== 'undefined' && ProductionService.getMasterData) {
        masterData = ProductionService.getMasterData();
      } else {
        masterData = {
          stages: typeof Config !== 'undefined' && Config.STAGES ? Config.STAGES : [],
          vendors: typeof Config !== 'undefined' && Config.VENDORS ? Config.VENDORS : [],
          delayReasons: typeof Config !== 'undefined' && Config.REASON_CODES ? Config.REASON_CODES : []
        };
      }

      return BaseController.success(masterData, 'Master datasets retrieved successfully');
    });
  }

  /**
   * GET /query or action=query
   * Reads raw data rows from specified spreadsheet tab name.
   * 
   * @param {Object} req - Normalized Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function querySheet(req) {
    return BaseController.logExecution('MasterController.querySheet', function () {
      const params = BaseController.extractRequest(req);
      const sheetName = params.sheet || params.sheetName;

      if (Utils.isEmpty(sheetName)) {
        BaseController.fail("Missing required query parameter 'sheet'", 400, 'MISSING_PARAM');
      }

      const cleanSheetName = SecurityService.sanitizeInput(sheetName);
      
      let rows = [];
      if (typeof SheetService !== 'undefined' && SheetService.readAll) {
        rows = SheetService.readAll(cleanSheetName);
      } else if (typeof BaseRepository !== 'undefined' && BaseRepository.findAll) {
        rows = BaseRepository.findAll(cleanSheetName);
      }

      return BaseController.success(rows, `Sheet '${cleanSheetName}' queried successfully`, { count: rows.length });
    });
  }

  /**
   * GET /master/stages or action=master/stages
   * Returns list of active production stage definitions.
   * 
   * @param {Object} req - Normalized Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getStages(req) {
    return BaseController.logExecution('MasterController.getStages', function () {
      const stages = typeof Config !== 'undefined' && Config.STAGES ? Config.STAGES : [];
      return BaseController.success(stages, 'Production stages retrieved successfully');
    });
  }

  /**
   * GET /master/vendors or action=master/vendors
   * Returns list of registered sublet repair vendors.
   * 
   * @param {Object} req - Normalized Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getVendors(req) {
    return BaseController.logExecution('MasterController.getVendors', function () {
      let vendors = [];
      if (typeof VendorRepository !== 'undefined' && VendorRepository.findAll) {
        vendors = VendorRepository.findAll();
      } else {
        vendors = typeof Config !== 'undefined' && Config.VENDORS ? Config.VENDORS : [];
      }
      return BaseController.success(vendors, 'Sublet vendors retrieved successfully');
    });
  }

  /**
   * GET /master/users or action=master/users
   * Returns active system users list.
   * 
   * @param {Object} req - Normalized Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getUsers(req) {
    return BaseController.logExecution('MasterController.getUsers', function () {
      let users = [];
      if (typeof UserRepository !== 'undefined' && UserRepository.findAll) {
        users = UserRepository.findAll();
      }
      return BaseController.success(users, 'System users retrieved successfully');
    });
  }

  return {
    getAllMasterData: getAllMasterData,
    querySheet: querySheet,
    getStages: getStages,
    getVendors: getVendors,
    getUsers: getUsers
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MasterController;
}
