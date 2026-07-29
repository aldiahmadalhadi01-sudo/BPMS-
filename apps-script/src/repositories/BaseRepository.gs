/**
 * Body & Paint Management System (BPMS) - Base Sheet Repository
 * 
 * Abstract repository class for Google Spreadsheet API persistence. Encapsulates
 * low-level sheet reads/writes, header-to-object mapping, in-memory RAM caching,
 * auto-indexing, soft deletes, batch operations, script locking, and pagination.
 * Repositories are the ONLY layer allowed to access SpreadsheetApp.
 * 
 * @module BaseRepository
 */

const BaseRepository = (function () {
  'use strict';

  /**
   * Helper to retrieve Google Sheet instance with error checking.
   * 
   * @param {string} sheetName - Name of the worksheet.
   * @returns {GoogleAppsScript.Spreadsheet.Sheet}
   */
  function openSheet(sheetName) {
    const ssId = typeof Environment !== 'undefined' && Environment.getSpreadsheetId ? Environment.getSpreadsheetId() : (typeof Config !== 'undefined' && Config.getSpreadsheetId ? Config.getSpreadsheetId() : null);
    let ss;
    if (ssId) {
      ss = SpreadsheetApp.openById(ssId);
    } else {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    }
    if (!ss) {
      throw new Error(`[BaseRepository] Failed to open spreadsheet with ID: '${ssId}'`);
    }
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      throw new Error(`[BaseRepository] Sheet '${sheetName}' does not exist in target spreadsheet`);
    }
    return sheet;
  }

  /**
   * Generates a cache key string for a sheet.
   * @private
   * @param {string} sheetName 
   * @returns {string}
   */
  function getCacheKey(sheetName) {
    return `bpms_repo_cache_${sheetName}`;
  }

  /**
   * Executes a high-performance batch range read in a single API call.
   * 
   * @param {string} sheetName - Target sheet tab name.
   * @param {string} [rangeA1] - Optional specific A1 notation range (e.g. 'A1:Z100').
   * @returns {Array<Array<*>>} Matrix of row values.
   */
  function batchRead(sheetName, rangeA1) {
    const sheet = openSheet(sheetName);
    if (rangeA1) {
      return sheet.getRange(rangeA1).getValues();
    }
    return sheet.getDataRange().getValues();
  }

  /**
   * High-performance bulk matrix writer. Writes 2D matrix in a single batch RPC call.
   * 
   * @param {string} sheetName - Target sheet tab name.
   * @param {Array<Array<*>>} rowsMatrix - 2D matrix of cell values.
   * @param {number} [startRow] - Optional start row 1-indexed.
   * @param {number} [startCol=1] - Optional start col 1-indexed.
   * @returns {number} Count of rows written.
   */
  function batchWrite(sheetName, rowsMatrix, startRow, startCol) {
    if (!rowsMatrix || !Array.isArray(rowsMatrix) || rowsMatrix.length === 0) return 0;
    const sheet = openSheet(sheetName);
    const colCount = rowsMatrix[0].length;
    const rowCount = rowsMatrix.length;

    if (startRow && startRow > 0) {
      const sCol = startCol || 1;
      sheet.getRange(startRow, sCol, rowCount, colCount).setValues(rowsMatrix);
    } else {
      const lastRow = sheet.getLastRow();
      sheet.getRange(lastRow + 1, 1, rowCount, colCount).setValues(rowsMatrix);
    }
    return rowCount;
  }

  /**
   * Executes a database lock wrapper using LockService.
   * 
   * @param {string} lockKey - Lock identifier label.
   * @param {Function} callbackFn - Callback operation.
   * @param {number} [timeoutMs=10000] - Lock wait timeout in milliseconds.
   * @returns {*} Callback result.
   */
  function lock(lockKey, callbackFn, timeoutMs) {
    const waitMs = typeof timeoutMs === 'number' ? timeoutMs : 10000;
    let scriptLock = null;
    let acquired = false;

    try {
      if (typeof LockService !== 'undefined' && LockService.getScriptLock) {
        scriptLock = LockService.getScriptLock();
        acquired = scriptLock.tryLock(waitMs);
        if (!acquired) {
          throw new Error(`[BaseRepository] Could not acquire script lock '${lockKey}' within ${waitMs}ms`);
        }
      }
      return callbackFn();
    } finally {
      if (scriptLock && acquired) {
        try {
          scriptLock.releaseLock();
        } catch (e) {
          // Ignore release lock error
        }
      }
    }
  }

  /**
   * Wraps read operation with script level caching.
   * 
   * @param {string} cacheKey - Storage cache key.
   * @param {Function} fetchFn - Function to resolve data if cache miss.
   * @param {number} [ttlSeconds=600] - Cache time-to-live in seconds.
   * @returns {*}
   */
  function cache(cacheKey, fetchFn, ttlSeconds) {
    const ttl = typeof ttlSeconds === 'number' ? ttlSeconds : 600;
    try {
      if (typeof CacheService !== 'undefined' && CacheService.getScriptCache) {
        const cached = CacheService.getScriptCache().get(cacheKey);
        if (cached) {
          const parsed = typeof Utils !== 'undefined' && Utils.safeJsonParse ? Utils.safeJsonParse(cached, null) : JSON.parse(cached);
          if (parsed) return parsed;
        }
      }
    } catch (e) {
      // Ignore cache lookup failure
    }

    const data = fetchFn();
    try {
      if (data && typeof CacheService !== 'undefined' && CacheService.getScriptCache) {
        const jsonStr = typeof Utils !== 'undefined' && Utils.safeJsonStringify ? Utils.safeJsonStringify(data) : JSON.stringify(data);
        if (jsonStr.length < 100000) {
          CacheService.getScriptCache().put(cacheKey, jsonStr, ttl);
        }
      }
    } catch (e) {
      // Ignore cache write error
    }
    return data;
  }

  /**
   * Creates a Repository Instance for a specific Google Sheet table.
   * 
   * @param {string} sheetName - Sheet table name from Config.SHEETS.
   * @param {string} [idField="id"] - Primary key column header name.
   * @param {Object} [options] - Repository options (e.g. cacheTtlSeconds).
   * @returns {Object} Repository instance.
   */
  function create(sheetName, idField, options) {
    const primaryKey = idField || 'id';
    const opts = options || {};
    const defaultTtl = typeof Config !== 'undefined' && Config.DEFAULTS ? Config.DEFAULTS.CACHE_TTL_MASTER_SECONDS : 600;
    const cacheTtl = opts.cacheTtlSeconds || defaultTtl;

    /**
     * Reads all rows from sheet as plain JavaScript Objects.
     * 
     * @param {boolean} [forceRefresh=false] - Skip cache read.
     * @returns {Array<Object>}
     */
    function readAll(forceRefresh) {
      const cacheKey = getCacheKey(sheetName);
      if (!forceRefresh) {
        try {
          const cachedVal = CacheService.getScriptCache().get(cacheKey);
          if (cachedVal) {
            const parsed = typeof Utils !== 'undefined' && Utils.safeJsonParse ? Utils.safeJsonParse(cachedVal, null) : JSON.parse(cachedVal);
            if (parsed && Array.isArray(parsed)) {
              return parsed;
            }
          }
        } catch (e) {
          // Fall back to sheet read
        }
      }

      const sheet = openSheet(sheetName);
      const data = sheet.getDataRange().getValues();
      if (!data || data.length <= 1) {
        return [];
      }

      const headers = data[0].map(h => String(h).trim());
      const rows = data.slice(1);

      // Filter out completely blank rows
      const records = rows.filter(row => row.some(cell => cell !== '' && cell !== null && cell !== undefined))
        .map(row => {
          const item = {};
          headers.forEach((header, idx) => {
            if (header) {
              item[header] = row[idx] !== undefined ? row[idx] : null;
            }
          });
          return item;
        });

      // Populate Cache
      try {
        const jsonStr = typeof Utils !== 'undefined' && Utils.safeJsonStringify ? Utils.safeJsonStringify(records) : JSON.stringify(records);
        if (jsonStr.length < 100000) {
          CacheService.getScriptCache().put(cacheKey, jsonStr, cacheTtl);
        }
      } catch (e) {
        // Cache write ignore
      }

      return records;
    }

    /**
     * Clears RAM cache for this repository.
     */
    function clearCache() {
      try {
        CacheService.getScriptCache().remove(getCacheKey(sheetName));
      } catch (e) {
        // Ignore cache clear error
      }
    }

    /**
     * Retrieves all records matching a filter criteria, with pagination and sorting support.
     * 
     * @param {Object|Function} [filter] - Property value match object or custom predicate callback.
     * @param {Object} [queryParams] - { page: 1, limit: 20, sortBy: 'createdAt', sortOrder: 'DESC', includeDeleted: false }
     * @returns {Object} { data: Array<Object>, total: number, page: number, limit: number, totalPages: number }
     */
    function findAll(filter, queryParams) {
      const params = queryParams || {};
      const includeDeleted = params.includeDeleted === true;
      let records = readAll();

      // Soft delete filtering
      if (!includeDeleted) {
        records = records.filter(r => r.isDeleted !== true && r.isDeleted !== 'TRUE' && r.isDeleted !== 1);
      }

      // Apply Filter
      if (typeof filter === 'function') {
        records = records.filter(filter);
      } else if (filter && typeof filter === 'object') {
        const keys = Object.keys(filter);
        if (keys.length > 0) {
          records = records.filter(item => {
            return keys.every(key => {
              if (filter[key] === undefined || filter[key] === null) return true;
              if (typeof filter[key] === 'string' && typeof item[key] === 'string') {
                return item[key].toLowerCase() === filter[key].toLowerCase();
              }
              return item[key] == filter[key];
            });
          });
        }
      }

      const total = records.length;

      // Apply Sorting
      if (params.sortBy) {
        const sortKey = params.sortBy;
        const isDesc = String(params.sortOrder || 'ASC').toUpperCase() === 'DESC';
        records.sort((a, b) => {
          let valA = a[sortKey];
          let valB = b[sortKey];
          if (valA === null || valA === undefined) valA = '';
          if (valB === null || valB === undefined) valB = '';
          if (valA < valB) return isDesc ? 1 : -1;
          if (valA > valB) return isDesc ? -1 : 1;
          return 0;
        });
      }

      // Apply Pagination
      const maxPageSize = typeof Config !== 'undefined' && Config.DEFAULTS ? Config.DEFAULTS.MAX_PAGE_SIZE : 100;
      const defaultPageSize = typeof Config !== 'undefined' && Config.DEFAULTS ? Config.DEFAULTS.DEFAULT_PAGE_SIZE : 20;

      const page = Math.max(1, parseInt(params.page || 1, 10));
      const limit = Math.min(maxPageSize, Math.max(1, parseInt(params.limit || defaultPageSize, 10)));
      const offset = (page - 1) * limit;
      const paginatedData = records.slice(offset, offset + limit);
      const totalPages = Math.ceil(total / limit) || 1;

      return {
        data: paginatedData,
        total: total,
        page: page,
        limit: limit,
        totalPages: totalPages
      };
    }

    /**
     * Finds a single entity by its primary key ID value.
     * 
     * @param {string|number} id - Target primary key value.
     * @returns {Object|null} Matching entity object or null.
     */
    function findById(id) {
      if (id === undefined || id === null || id === '') return null;
      const records = readAll();
      const match = records.find(r => r[primaryKey] == id && r.isDeleted !== true && r.isDeleted !== 'TRUE');
      return match || null;
    }

    /**
     * Finds the first entity matching filter conditions.
     * 
     * @param {Object|Function} filter - Filter predicate or property matching object.
     * @returns {Object|null}
     */
    function findOne(filter) {
      const res = findAll(filter, { page: 1, limit: 1 });
      return res.data && res.data.length > 0 ? res.data[0] : null;
    }

    /**
     * Inserts a new record into the spreadsheet sheet.
     * Auto-populates Primary Key UUID, createdAt, and updatedAt timestamps.
     * 
     * @param {Object} entityData - New record DTO.
     * @returns {Object} Newly created record object.
     */
    function save(entityData) {
      const sheet = openSheet(sheetName);
      const data = sheet.getDataRange().getValues();
      if (!data || data.length === 0) {
        throw new Error(`[BaseRepository] Sheet '${sheetName}' is missing header row`);
      }

      const headers = data[0].map(h => String(h).trim());
      const record = typeof Utils !== 'undefined' && Utils.deepClone ? Utils.deepClone(entityData || {}) : Object.assign({}, entityData);

      // Auto-assign primary key if missing
      if (!record[primaryKey]) {
        const genId = typeof Utils !== 'undefined' && Utils.generateRequestId ? Utils.generateRequestId() : 'id_' + Date.now();
        record[primaryKey] = genId.replace('req-', `${sheetName.toLowerCase()}_`);
      }

      // Auto-assign timestamps
      const nowIso = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
      record.createdAt = record.createdAt || nowIso;
      record.updatedAt = nowIso;
      if (record.isDeleted === undefined) record.isDeleted = false;

      // Convert object to row matrix aligned with sheet headers
      const rowToAppend = headers.map(header => {
        const val = record[header];
        if (val === undefined || val === null) return '';
        if (typeof val === 'object') return JSON.stringify(val);
        return val;
      });

      sheet.appendRow(rowToAppend);
      clearCache();

      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[BaseRepository] Created record in '${sheetName}' with ${primaryKey}='${record[primaryKey]}'`);
      }
      return record;
    }

    /**
     * Updates an existing record in place inside the Google Sheet by primary key ID.
     * 
     * @param {string|number} id - Target primary key value.
     * @param {Object} updateData - Partial update object properties.
     * @returns {Object|null} Updated full record object or null if not found.
     */
    function update(id, updateData) {
      if (id === undefined || id === null || id === '') return null;
      const sheet = openSheet(sheetName);
      const data = sheet.getDataRange().getValues();
      if (!data || data.length <= 1) return null;

      const headers = data[0].map(h => String(h).trim());
      const pkIndex = headers.indexOf(primaryKey);
      if (pkIndex === -1) {
        throw new Error(`[BaseRepository] Primary key field '${primaryKey}' not found in headers of sheet '${sheetName}'`);
      }

      let targetRowIndex = -1; // 1-based sheet row index
      let existingRecord = null;

      for (let i = 1; i < data.length; i++) {
        if (data[i][pkIndex] == id) {
          targetRowIndex = i + 1; // Spreadsheet 1-indexed
          existingRecord = {};
          headers.forEach((h, idx) => existingRecord[h] = data[i][idx]);
          break;
        }
      }

      if (targetRowIndex === -1 || !existingRecord) {
        if (typeof Logger !== 'undefined' && Logger.warn) {
          Logger.warn(`[BaseRepository] Record with ${primaryKey}='${id}' not found for update in '${sheetName}'`);
        }
        return null;
      }

      // Merge existing with updates
      const updatedRecord = Object.assign({}, existingRecord, updateData, {
        [primaryKey]: id, // Preserve ID
        updatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
      });

      const rowValues = headers.map(header => {
        const val = updatedRecord[header];
        if (val === undefined || val === null) return '';
        if (typeof val === 'object') return JSON.stringify(val);
        return val;
      });

      sheet.getRange(targetRowIndex, 1, 1, headers.length).setValues([rowValues]);
      clearCache();

      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[BaseRepository] Updated record in '${sheetName}' at row ${targetRowIndex} (${primaryKey}='${id}')`);
      }
      return updatedRecord;
    }

    /**
     * Deletes a record from sheet (Soft delete by default, setting isDeleted=true).
     * 
     * @param {string|number} id - Target primary key ID.
     * @param {boolean} [hardDelete=false] - Perform physical sheet row removal if true.
     * @returns {boolean} True if successfully deleted.
     */
    function remove(id, hardDelete) {
      if (id === undefined || id === null || id === '') return false;

      if (!hardDelete) {
        const updated = update(id, { isDeleted: true, status: 'INACTIVE' });
        return updated !== null;
      }

      const sheet = openSheet(sheetName);
      const data = sheet.getDataRange().getValues();
      if (!data || data.length <= 1) return false;

      const headers = data[0].map(h => String(h).trim());
      const pkIndex = headers.indexOf(primaryKey);
      if (pkIndex === -1) return false;

      for (let i = 1; i < data.length; i++) {
        if (data[i][pkIndex] == id) {
          sheet.deleteRow(i + 1);
          clearCache();
          if (typeof Logger !== 'undefined' && Logger.info) {
            Logger.info(`[BaseRepository] Hard deleted row ${i + 1} from '${sheetName}' (${primaryKey}='${id}')`);
          }
          return true;
        }
      }

      return false;
    }

    /**
     * Batch inserts multiple entity records into sheet using a single efficient API call.
     * 
     * @param {Array<Object>} recordsArray - Array of entity data objects.
     * @returns {Array<Object>} List of created entity objects.
     */
    function batchSave(recordsArray) {
      if (!recordsArray || !Array.isArray(recordsArray) || recordsArray.length === 0) return [];
      const sheet = openSheet(sheetName);
      const data = sheet.getDataRange().getValues();
      if (!data || data.length === 0) {
        throw new Error(`[BaseRepository] Sheet '${sheetName}' is missing header row`);
      }

      const headers = data[0].map(h => String(h).trim());
      const nowIso = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
      const preparedRecords = [];

      const rowsToAppend = recordsArray.map(item => {
        const record = typeof Utils !== 'undefined' && Utils.deepClone ? Utils.deepClone(item || {}) : Object.assign({}, item);
        if (!record[primaryKey]) {
          const genId = typeof Utils !== 'undefined' && Utils.generateRequestId ? Utils.generateRequestId() : 'id_' + Date.now();
          record[primaryKey] = genId.replace('req-', `${sheetName.toLowerCase()}_`);
        }
        record.createdAt = record.createdAt || nowIso;
        record.updatedAt = nowIso;
        if (record.isDeleted === undefined) record.isDeleted = false;

        preparedRecords.push(record);

        return headers.map(header => {
          const val = record[header];
          if (val === undefined || val === null) return '';
          if (typeof val === 'object') return JSON.stringify(val);
          return val;
        });
      });

      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, rowsToAppend.length, headers.length).setValues(rowsToAppend);
      clearCache();

      if (typeof Logger !== 'undefined' && Logger.info) {
        Logger.info(`[BaseRepository] Batch saved ${preparedRecords.length} records into '${sheetName}'`);
      }
      return preparedRecords;
    }

    /**
     * Counts total records matching filter predicate.
     * 
     * @param {Object|Function} [filter] - Filter condition.
     * @returns {number}
     */
    function count(filter) {
      const res = findAll(filter, { limit: 10000 });
      return res.total || 0;
    }

    return {
      sheetName: sheetName,
      primaryKey: primaryKey,
      readAll: readAll,
      clearCache: clearCache,
      findAll: findAll,
      findById: findById,
      findOne: findOne,
      save: save,
      update: update,
      remove: remove,
      batchSave: batchSave,
      count: count
    };
  }

  return {
    openSheet: openSheet,
    batchRead: batchRead,
    batchWrite: batchWrite,
    lock: lock,
    cache: cache,
    create: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BaseRepository;
}
