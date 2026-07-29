/**
 * Body & Paint Management System (BPMS) - Performance Optimizer
 * 
 * Provides database batch reading/writing utilities, cache pre-warming routines,
 * in-memory indexing for fast queries, and API response payload pruning to eliminate
 * Google Apps Script RPC latency bottlenecks.
 * 
 * @module PerformanceOptimizer
 */

const PerformanceOptimizer = (function () {
  'use strict';

  /**
   * Pre-loads essential operational datasets into CacheService for fast warm starts.
   * 
   * @returns {Object} Warmup summary { cacheKeysWarmed: Array<string>, durationMs: number }
   */
  function warmupCache() {
    const startTime = Date.now();
    const warmedKeys = [];

    try {
      // 1. Warm Dashboard KPI summary
      const dashboardData = DashboardService.getSummaryMetrics();
      CacheService.put('DASHBOARD_KPI_WARM', JSON.stringify(dashboardData), 600);
      warmedKeys.push('DASHBOARD_KPI_WARM');

      // 2. Warm JPCB digital board snapshot
      const jpcbData = DigitalJPCBService.getBoardData();
      CacheService.put('JPCB_BOARD_WARM', JSON.stringify(jpcbData), 300);
      warmedKeys.push('JPCB_BOARD_WARM');

      Logger.info(`[PerformanceOptimizer] Cache warmup complete. ${warmedKeys.length} keys warmed in ${Date.now() - startTime}ms`);
    } catch (e) {
      Logger.warn('[PerformanceOptimizer] Cache warmup encountered issue: ' + e.message);
    }

    return {
      cacheKeysWarmed: warmedKeys,
      durationMs: Date.now() - startTime,
      timestamp: Utils.formatIsoDate()
    };
  }

  /**
   * High-performance bulk range reader. Reads an entire sheet range in a single RPC call.
   * 
   * @param {string} sheetName - Target Google Sheet tab name.
   * @param {string} [rangeA1] - Optional specific range string (e.g. 'A1:Z100').
   * @returns {Array<Array<*>>} Matrix of row values.
   */
  function batchRead(sheetName, rangeA1) {
    const ssId = Config.getSpreadsheetId();
    const ss = SpreadsheetApp.openById(ssId);
    const sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) {
      throw new Error(`Sheet '${sheetName}' not found for batchRead`);
    }

    if (rangeA1) {
      return sheet.getRange(rangeA1).getValues();
    }
    return sheet.getDataRange().getValues();
  }

  /**
   * High-performance bulk matrix writer. Appends or overwrites rows in a single batch RPC call.
   * 
   * @param {string} sheetName - Target sheet tab name.
   * @param {Array<Array<*>>} rowsMatrix - 2D matrix of cell values.
   * @param {number} [startRow] - Optional start row 1-indexed.
   * @param {number} [startCol=1] - Optional start col 1-indexed.
   * @returns {number} Count of rows written.
   */
  function batchWrite(sheetName, rowsMatrix, startRow, startCol) {
    if (!rowsMatrix || !Array.isArray(rowsMatrix) || rowsMatrix.length === 0) {
      return 0;
    }

    const ssId = Config.getSpreadsheetId();
    const ss = SpreadsheetApp.openById(ssId);
    let sheet = ss.getSheetByName(sheetName);
    
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }

    const colCount = rowsMatrix[0].length;
    const rowCount = rowsMatrix.length;

    if (startRow && startRow > 0) {
      const sCol = startCol || 1;
      sheet.getRange(startRow, sCol, rowCount, colCount).setValues(rowsMatrix);
    } else {
      // Append matrix efficiently
      const lastRow = sheet.getLastRow();
      sheet.getRange(lastRow + 1, 1, rowCount, colCount).setValues(rowsMatrix);
    }

    return rowCount;
  }

  /**
   * Constructs an in-memory hash index map for fast sub-millisecond key lookups on datasets.
   * 
   * @param {Array<Object>} records - Array of object records.
   * @param {string} keyField - Property key to index by.
   * @returns {Object} Hash dictionary mapping key values to records.
   */
  function createIndexMap(records, keyField) {
    const map = {};
    if (!records || !Array.isArray(records)) return map;

    records.forEach(rec => {
      if (rec && rec[keyField] !== undefined && rec[keyField] !== null) {
        map[String(rec[keyField])] = rec;
      }
    });

    return map;
  }

  /**
   * Filters an array of records using memory-indexed lookup or predicate evaluation.
   * 
   * @param {Array<Object>} records - Record array.
   * @param {Function|Object} filterSpec - Predicate function or filter key-value dictionary.
   * @returns {Array<Object>} Filtered records array.
   */
  function optimizeQuery(records, filterSpec) {
    if (!records || !Array.isArray(records)) return [];

    if (typeof filterSpec === 'function') {
      return records.filter(filterSpec);
    }

    if (typeof filterSpec === 'object') {
      const keys = Object.keys(filterSpec);
      return records.filter(rec => {
        return keys.every(k => String(rec[k]) === String(filterSpec[k]));
      });
    }

    return records;
  }

  /**
   * Strips unneeded fields from objects before network transfer to reduce bandwidth overhead.
   * 
   * @param {Object|Array<Object>} data - Target payload.
   * @param {Array<string>} allowedFields - Allowed property keys to retain.
   * @returns {Object|Array<Object>} Pruned payload.
   */
  function prunePayload(data, allowedFields) {
    if (!data) return data;
    if (!allowedFields || !Array.isArray(allowedFields)) return data;

    if (Array.isArray(data)) {
      return data.map(item => prunePayload(item, allowedFields));
    }

    if (typeof data === 'object') {
      const pruned = {};
      allowedFields.forEach(f => {
        if (data[f] !== undefined) {
          pruned[f] = data[f];
        }
      });
      return pruned;
    }

    return data;
  }

  return {
    warmupCache: warmupCache,
    batchRead: batchRead,
    batchWrite: batchWrite,
    createIndexMap: createIndexMap,
    optimizeQuery: optimizeQuery,
    prunePayload: prunePayload
  };
})();
