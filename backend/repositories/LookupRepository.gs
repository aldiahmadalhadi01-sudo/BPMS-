/**
 * Body & Paint Management System (BPMS) - Master Lookup & Reference Repository
 * 
 * Manages reference lookups (LOOKUP), work stalls (MASTER_STALL), standard process
 * stages (MASTER_PROCESS), vehicle body panels (MASTER_PANEL), and damage types (MASTER_DAMAGE_TYPE).
 * Heavily cached for high-performance dropdowns and validation routines.
 * 
 * @module LookupRepository
 */

const LookupRepository = (function () {
  'use strict';

  // Instantiate Base Repositories for Master Lookup Tables
  const lookupRepo = BaseRepository.create(Config.SHEETS.LOOKUP, 'lookupId', {
    cacheTtlSeconds: Config.DEFAULTS.CACHE_TTL_LOOKUP_SECONDS
  });
  const stallRepo = BaseRepository.create(Config.SHEETS.MASTER_STALL, 'stallId', {
    cacheTtlSeconds: Config.DEFAULTS.CACHE_TTL_JOB_SECONDS
  });
  const processMasterRepo = BaseRepository.create(Config.SHEETS.MASTER_PROCESS, 'processId', {
    cacheTtlSeconds: Config.DEFAULTS.CACHE_TTL_LOOKUP_SECONDS
  });
  const panelRepo = BaseRepository.create(Config.SHEETS.MASTER_PANEL, 'panelId', {
    cacheTtlSeconds: Config.DEFAULTS.CACHE_TTL_LOOKUP_SECONDS
  });
  const damageTypeRepo = BaseRepository.create(Config.SHEETS.MASTER_DAMAGE_TYPE, 'damageTypeId', {
    cacheTtlSeconds: Config.DEFAULTS.CACHE_TTL_LOOKUP_SECONDS
  });

  /**
   * Retrieves reference lookup entries for a specific lookup category string.
   * e.g. 'JOB_PRIORITY', 'STOP_REASON', 'PAYMENT_METHOD', 'DOCUMENT_TYPE', 'FUEL_LEVEL'
   * 
   * @param {string} category - Target lookup category identifier.
   * @returns {Array<Object>} List of active lookup items sorted by displayOrder.
   */
  function getByCategory(category) {
    if (!category) return [];
    const cleanCategory = String(category).trim().toUpperCase();

    const items = lookupRepo.readAll().filter(item => {
      if (item.isDeleted === true || item.isActive === false || item.isActive === 'FALSE' || item.isActive === 0) return false;
      return item.category && String(item.category).trim().toUpperCase() === cleanCategory;
    });

    return items.sort((a, b) => (Number(a.displayOrder || 0) - Number(b.displayOrder || 0)));
  }

  /**
   * Retrieves all active lookup records grouped into a single dictionary object.
   * Format: { "JOB_PRIORITY": [...], "STOP_REASON": [...], ... }
   * 
   * @returns {Object<string, Array<Object>>} Grouped lookups object.
   */
  function getAllLookupsGrouped() {
    const all = lookupRepo.readAll().filter(item => {
      return item.isDeleted !== true && item.isActive !== false && item.isActive !== 'FALSE';
    });

    const grouped = {};
    all.forEach(item => {
      const cat = String(item.category || 'GENERAL').trim().toUpperCase();
      if (!grouped[cat]) {
        grouped[cat] = [];
      }
      grouped[cat].push(item);
    });

    // Sort each category by displayOrder
    Object.keys(grouped).forEach(cat => {
      grouped[cat].sort((a, b) => (Number(a.displayOrder || 0) - Number(b.displayOrder || 0)));
    });

    return grouped;
  }

  /**
   * Retrieves all workshop work stalls (MASTER_STALL).
   * 
   * @param {Object} [filter] - Optional filter options (e.g. { processCategory: 'PAINTING' }).
   * @returns {Array<Object>} List of stall objects.
   */
  function getStalls(filter) {
    return stallRepo.readAll().filter(stall => {
      if (stall.isDeleted === true || stall.status === 'INACTIVE') return false;
      if (filter && filter.processCategory) {
        if (String(stall.processCategory).toUpperCase() !== String(filter.processCategory).toUpperCase()) {
          return false;
        }
      }
      if (filter && filter.isOccupied !== undefined) {
        const occ = stall.isOccupied === true || stall.isOccupied === 'TRUE' || stall.isOccupied === 1;
        if (occ !== filter.isOccupied) return false;
      }
      return true;
    });
  }

  /**
   * Retrieves stalls filtered by occupancy availability.
   * 
   * @param {boolean} [availableOnly=false] - Return only non-occupied stalls.
   * @returns {Array<Object>}
   */
  function getStallsByStatus(availableOnly) {
    return getStalls({ isOccupied: availableOnly ? false : undefined });
  }

  /**
   * Retrieves standard workshop stage processes (MASTER_PROCESS) sorted in workflow sequence.
   * 
   * @returns {Array<Object>}
   */
  function getProcesses() {
    const processes = processMasterRepo.readAll().filter(p => p.isDeleted !== true && p.status !== 'INACTIVE');
    return processes.sort((a, b) => Number(a.sequence || 0) - Number(b.sequence || 0));
  }

  /**
   * Retrieves master vehicle body panel definitions (MASTER_PANEL).
   * e.g., Hood, Front Bumper, Left Front Fender, Rear Bumper, Roof, Trunk.
   * 
   * @returns {Array<Object>}
   */
  function getPanels() {
    return panelRepo.readAll().filter(p => p.isDeleted !== true && p.status !== 'INACTIVE');
  }

  /**
   * Retrieves master vehicle damage type classification definitions (MASTER_DAMAGE_TYPE).
   * e.g., Light Scratch, Heavy Dent, Frame Deformation, Paint Chip.
   * 
   * @returns {Array<Object>}
   */
  function getDamageTypes() {
    return damageTypeRepo.readAll().filter(d => d.isDeleted !== true && d.status !== 'INACTIVE');
  }

  /**
   * Flushes and invalidates RAM caches for all lookup master tables.
   */
  function clearAllCaches() {
    lookupRepo.clearCache();
    stallRepo.clearCache();
    processMasterRepo.clearCache();
    panelRepo.clearCache();
    damageTypeRepo.clearCache();
    Logger.info('[LookupRepository] All master lookup caches invalidated successfully');
  }

  return {
    // Lookup table CRUD
    findAll: lookupRepo.findAll,
    findById: lookupRepo.findById,
    save: lookupRepo.save,
    update: lookupRepo.update,
    remove: lookupRepo.remove,

    // Domain Specific Master Methods
    getByCategory: getByCategory,
    getAllLookupsGrouped: getAllLookupsGrouped,
    getStalls: getStalls,
    getStallsByStatus: getStallsByStatus,
    getProcesses: getProcesses,
    getPanels: getPanels,
    getDamageTypes: getDamageTypes,
    clearAllCaches: clearAllCaches
  };
})();
