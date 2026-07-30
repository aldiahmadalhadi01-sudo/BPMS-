/**
 * Body & Paint Management System (BPMS) - Base Sheet Repository
 * 
 * Abstract base repository for Google Spreadsheet API persistence. Encapsulates
 * low-level sheet reads/writes, header-to-object mapping, in-memory CacheService caching,
 * auto-indexing, soft deletes, batch operations, script locking, and validation.
 * Repositories are the ONLY layer allowed to access SpreadsheetApp.
 * 
 * @module BaseRepository
 */

const BaseRepository = (function () {
  'use strict';

  /**
   * Cached Spreadsheet instance handle to avoid repeated openById calls.
   * @type {GoogleAppsScript.Spreadsheet.Spreadsheet|null}
   */
  let cachedSpreadsheetInstance = null;

  /**
   * Opens and returns the target Google Spreadsheet document.
   * Caches the spreadsheet handle per execution context for peak performance.
   * 
   * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
   */
  function openSpreadsheet() {
    if (cachedSpreadsheetInstance) {
      return cachedSpreadsheetInstance;
    }

    const ssId = typeof Environment !== 'undefined' && Environment.getSpreadsheetId
      ? Environment.getSpreadsheetId()
      : (typeof Config !== 'undefined' && Config.getSpreadsheetId ? Config.getSpreadsheetId() : null);

    if (ssId) {
      cachedSpreadsheetInstance = SpreadsheetApp.openById(ssId);
    } else {
      cachedSpreadsheetInstance = SpreadsheetApp.getActiveSpreadsheet();
    }

    if (!cachedSpreadsheetInstance) {
      throw new Error(`[BaseRepository] Failed to acquire Google Spreadsheet handle (ID: '${ssId}')`);
    }

    return cachedSpreadsheetInstance;
  }

  /**
   * Opens a specific worksheet tab by name from the active spreadsheet.
   * 
   * @param {string} sheetName - Name of worksheet tab.
   * @returns {GoogleAppsScript.Spreadsheet.Sheet}
   */
  function openSheet(sheetName) {
    if (!sheetName) throw new Error('[BaseRepository] sheetName parameter is required');
    const ss = openSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      throw new Error(`[BaseRepository] Sheet '${sheetName}' does not exist in spreadsheet ID '${ss.getId()}'`);
    }
    return sheet;
  }

  /**
   * Generates a key-to-column index mapping for a sheet header row.
   * 
   * @param {string} sheetName - Target sheet name.
   * @returns {Object} Map of header key -> 0-indexed column index.
   */
  function getHeaderMap(sheetName) {
    const sheet = openSheet(sheetName);
    const lastCol = sheet.getLastColumn();
    if (lastCol === 0) return {};

    const headerRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    const map = {};
    headerRow.forEach((colName, index) => {
      const cleanHeader = String(colName || '').trim();
      if (cleanHeader) {
        map[cleanHeader] = index;
      }
    });
    return map;
  }

  /**
   * Generates cache key for repository sheet entries.
   * @private
   */
  function getCacheKey(sheetName) {
    const ns = typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.CACHE_NAMESPACE.REPO : 'bpms_repo_cache_';
    return `${ns}${sheetName}`;
  }

  /**
   * Reads value from CacheService.
   * 
   * @param {string} key 
   * @returns {*} Parsed value or null
   */
  function getCached(key) {
    try {
      if (typeof CacheRepository !== 'undefined' && CacheRepository.get) {
        return CacheRepository.get(key);
      }
      if (typeof CacheService !== 'undefined' && CacheService.getScriptCache) {
        const str = CacheService.getScriptCache().get(key);
        if (str) {
          return typeof Utils !== 'undefined' && Utils.safeJsonParse ? Utils.safeJsonParse(str, null) : JSON.parse(str);
        }
      }
    } catch (e) {
      // Ignore cache error
    }
    return null;
  }

  /**
   * Stores value into CacheService.
   * 
   * @param {string} key 
   * @param {*} value 
   * @param {number} [ttl=600] 
   */
  function setCached(key, value, ttl) {
    const ttlSeconds = typeof ttl === 'number' ? ttl : 600;
    try {
      if (typeof CacheRepository !== 'undefined' && CacheRepository.put) {
        CacheRepository.put(key, value, ttlSeconds);
        return;
      }
      if (value !== undefined && value !== null && typeof CacheService !== 'undefined' && CacheService.getScriptCache) {
        const jsonStr = typeof Utils !== 'undefined' && Utils.safeJsonStringify ? Utils.safeJsonStringify(value) : JSON.stringify(value);
        if (jsonStr.length < 90000) {
          CacheService.getScriptCache().put(key, jsonStr, ttlSeconds);
        }
      }
    } catch (e) {
      // Ignore cache write error
    }
  }

  /**
   * Removes cache key from CacheService.
   * 
   * @param {string} sheetName 
   */
  function invalidateCache(sheetName) {
    const key = getCacheKey(sheetName);
    try {
      if (typeof CacheRepository !== 'undefined' && CacheRepository.remove) {
        CacheRepository.remove(key);
        return;
      }
      if (typeof CacheService !== 'undefined' && CacheService.getScriptCache) {
        CacheService.getScriptCache().remove(key);
      }
    } catch (e) {
      // Ignore cache remove error
    }
  }

  /**
   * Executes batch range matrix read in a single API round-trip.
   * 
   * @param {string} sheetName - Target worksheet.
   * @param {string} [rangeA1] - Optional specific A1 notation range.
   * @returns {Array<Array<*>>} 2D Matrix of row cells.
   */
  function batchRead(sheetName, rangeA1) {
    const sheet = openSheet(sheetName);
    if (rangeA1) {
      return sheet.getRange(rangeA1).getValues();
    }
    return sheet.getDataRange().getValues();
  }

  /**
   * Executes batch write of 2D matrix in a single API call.
   * 
   * @param {string} sheetName 
   * @param {Array<Array<*>>} rowsMatrix 
   * @param {number} [startRow] 1-indexed start row.
   * @param {number} [startCol=1] 1-indexed start col.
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
   * Acquires LockService lock for critical section execution.
   * 
   * @param {string} lockKey - Identifier.
   * @param {number} [timeoutMs=10000] 
   * @returns {GoogleAppsScript.Lock.Lock} Acquired script lock object.
   */
  function beginLock(lockKey, timeoutMs) {
    const waitMs = typeof timeoutMs === 'number' ? timeoutMs : 10000;
    if (typeof LockService !== 'undefined' && LockService.getScriptLock) {
      const lock = LockService.getScriptLock();
      const acquired = lock.tryLock(waitMs);
      if (!acquired) {
        throw new Error(`[BaseRepository] Failed to acquire lock '${lockKey}' within ${waitMs}ms`);
      }
      return lock;
    }
    return null;
  }

  /**
   * Releases an acquired LockService lock safely.
   * 
   * @param {GoogleAppsScript.Lock.Lock} scriptLock 
   */
  function releaseLock(scriptLock) {
    if (scriptLock) {
      try {
        scriptLock.releaseLock();
      } catch (e) {
        // Lock already released or expired
      }
    }
  }

  /**
   * Validates sheet headers against expected schema structure.
   * 
   * @param {string} sheetName 
   * @param {Array<string>} expectedHeaders 
   * @returns {boolean} True if all expected headers exist.
   */
  function validateHeader(sheetName, expectedHeaders) {
    if (!expectedHeaders || expectedHeaders.length === 0) return true;
    const headerMap = getHeaderMap(sheetName);
    const missing = expectedHeaders.filter(h => headerMap[h] === undefined);
    if (missing.length > 0) {
      if (typeof Logger !== 'undefined' && Logger.warn) {
        Logger.warn(`[BaseRepository] Sheet '${sheetName}' missing expected headers: [${missing.join(', ')}]`);
      }
      return false;
    }
    return true;
  }

  /**
   * Creates a Repository Instance bound to a specific Google Sheet table.
   * 
   * @param {string} sheetName - Target worksheet name.
   * @param {string} [idField="id"] - Primary key header column name.
   * @param {Object} [options] - Configuration parameters.
   * @returns {Object} Full entity repository object.
   */
  function create(sheetName, idField, options) {
    const primaryKey = idField || 'id';
    const opts = options || {};
    const defaultTtl = typeof RepositoryConstants !== 'undefined'
      ? RepositoryConstants.CACHE_TTL.MASTER_DATA
      : 600;
    const cacheTtl = opts.cacheTtlSeconds || defaultTtl;

    /**
     * Reads all raw rows from sheet and converts to entity objects.
     * Uses CacheService when available.
     * 
     * @param {boolean} [forceRefresh=false]
     * @returns {Array<Object>}
     */
    function readAll(forceRefresh) {
      const cacheKey = getCacheKey(sheetName);
      if (!forceRefresh) {
        const cached = getCached(cacheKey);
        if (cached && Array.isArray(cached)) {
          return cached;
        }
      }

      const data = batchRead(sheetName);
      if (!data || data.length <= 1) {
        return [];
      }

      const headers = data[0].map(h => String(h).trim());
      const rows = data.slice(1);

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

      setCached(cacheKey, records, cacheTtl);
      return records;
    }

    /**
     * Clears cache for this specific repository sheet.
     */
    function clearCache() {
      invalidateCache(sheetName);
    }

    /**
     * Retrieves records based on filter and query parameters.
     * 
     * @param {Object|Function} [filter] 
     * @param {Object} [queryParams] 
     * @returns {Object} { data: Array<Object>, total: number, page: number, limit: number, totalPages: number }
     */
    function findAll(filter, queryParams) {
      const params = queryParams || {};
      const includeDeleted = params.includeDeleted === true;
      let records = readAll();

      if (!includeDeleted) {
        records = records.filter(r => r.isDeleted !== true && r.isDeleted !== 'TRUE' && r.isDeleted !== 1);
      }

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

      const page = Math.max(1, parseInt(params.page || 1, 10));
      const limit = Math.min(500, Math.max(1, parseInt(params.limit || 50, 10)));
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
     * Executes predicate filter query on repository records.
     * 
     * @param {Function} predicate 
     * @returns {Array<Object>}
     */
    function findWhere(predicate) {
      if (typeof predicate !== 'function') return [];
      const res = findAll(predicate, { limit: 10000 });
      return res.data || [];
    }

    /**
     * Finds single record by primary key ID.
     * 
     * @param {string|number} id 
     * @returns {Object|null}
     */
    function findById(id) {
      if (id === undefined || id === null || id === '') return null;
      const records = readAll();
      const match = records.find(r => r[primaryKey] == id && r.isDeleted !== true && r.isDeleted !== 'TRUE');
      return match || null;
    }

    /**
     * Finds first record matching predicate/object filter.
     * 
     * @param {Object|Function} filter 
     * @returns {Object|null}
     */
    function findOne(filter) {
      const res = findAll(filter, { page: 1, limit: 1 });
      return res.data && res.data.length > 0 ? res.data[0] : null;
    }

    /**
     * Checks if record matching filter exists in database.
     * 
     * @param {Object|Function} filter 
     * @returns {boolean}
     */
    function exists(filter) {
      return findOne(filter) !== null;
    }

    /**
     * Inserts a new record into sheet with primary key and ISO timestamps.
     * 
     * @param {Object} entityData 
     * @returns {Object} Created record.
     */
    function insert(entityData) {
      const sheet = openSheet(sheetName);
      const headerMap = getHeaderMap(sheetName);
      const headers = Object.keys(headerMap);
      if (headers.length === 0) {
        throw new Error(`[BaseRepository] Sheet '${sheetName}' contains no header metadata`);
      }

      const record = typeof Utils !== 'undefined' && Utils.deepClone ? Utils.deepClone(entityData || {}) : Object.assign({}, entityData);

      if (!record[primaryKey]) {
        const genId = typeof Utils !== 'undefined' && Utils.generateRequestId ? Utils.generateRequestId() : 'id_' + Date.now();
        record[primaryKey] = genId.replace('req-', `${sheetName.toLowerCase()}_`);
      }

      const nowIso = typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString();
      record.createdAt = record.createdAt || nowIso;
      record.updatedAt = nowIso;
      if (record.isDeleted === undefined) record.isDeleted = false;

      const rowToAppend = headers.map(header => {
        const val = record[header];
        if (val === undefined || val === null) return '';
        if (typeof val === 'object') return JSON.stringify(val);
        return val;
      });

      const lock = beginLock(`lock_${sheetName}`);
      try {
        sheet.appendRow(rowToAppend);
        clearCache();

        // Audit Trail auto-logging if available
        if (typeof AuditRepository !== 'undefined' && AuditRepository.log) {
          AuditRepository.log({
            module: sheetName,
            action: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.AUDIT_ACTION.INSERT : 'INSERT',
            newValue: record,
            status: 'SUCCESS'
          });
        }
      } finally {
        releaseLock(lock);
      }

      return record;
    }

    /**
     * Alias for insert.
     */
    function save(entityData) {
      return insert(entityData);
    }

    /**
     * Updates an existing record by primary key ID.
     * 
     * @param {string|number} id 
     * @param {Object} updateData 
     * @returns {Object|null} Updated entity or null if not found.
     */
    function update(id, updateData) {
      if (id === undefined || id === null || id === '') return null;
      const sheet = openSheet(sheetName);
      const data = batchRead(sheetName);
      if (!data || data.length <= 1) return null;

      const headers = data[0].map(h => String(h).trim());
      const pkIndex = headers.indexOf(primaryKey);
      if (pkIndex === -1) {
        throw new Error(`[BaseRepository] Primary key column '${primaryKey}' missing in sheet '${sheetName}'`);
      }

      let targetRowIndex = -1;
      let existingRecord = null;

      for (let i = 1; i < data.length; i++) {
        if (data[i][pkIndex] == id) {
          targetRowIndex = i + 1; // 1-indexed
          existingRecord = {};
          headers.forEach((h, idx) => existingRecord[h] = data[i][idx]);
          break;
        }
      }

      if (targetRowIndex === -1 || !existingRecord) {
        return null;
      }

      const updatedRecord = Object.assign({}, existingRecord, updateData, {
        [primaryKey]: id,
        updatedAt: typeof Utils !== 'undefined' && Utils.formatIsoDate ? Utils.formatIsoDate() : new Date().toISOString()
      });

      const rowValues = headers.map(header => {
        const val = updatedRecord[header];
        if (val === undefined || val === null) return '';
        if (typeof val === 'object') return JSON.stringify(val);
        return val;
      });

      const lock = beginLock(`lock_${sheetName}`);
      try {
        sheet.getRange(targetRowIndex, 1, 1, headers.length).setValues([rowValues]);
        clearCache();

        if (typeof AuditRepository !== 'undefined' && AuditRepository.log) {
          AuditRepository.log({
            module: sheetName,
            action: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.AUDIT_ACTION.UPDATE : 'UPDATE',
            oldValue: existingRecord,
            newValue: updatedRecord,
            status: 'SUCCESS'
          });
        }
      } finally {
        releaseLock(lock);
      }

      return updatedRecord;
    }

    /**
     * Deletes record by primary key ID (Soft delete setting isDeleted=true by default).
     * 
     * @param {string|number} id 
     * @param {boolean} [hardDelete=false] 
     * @returns {boolean} True if successfully deleted.
     */
    function remove(id, hardDelete) {
      if (id === undefined || id === null || id === '') return false;

      if (!hardDelete) {
        const updated = update(id, { isDeleted: true, status: 'INACTIVE' });
        return updated !== null;
      }

      const sheet = openSheet(sheetName);
      const data = batchRead(sheetName);
      if (!data || data.length <= 1) return false;

      const headers = data[0].map(h => String(h).trim());
      const pkIndex = headers.indexOf(primaryKey);
      if (pkIndex === -1) return false;

      let rowDeleted = false;
      const lock = beginLock(`lock_${sheetName}`);
      try {
        for (let i = 1; i < data.length; i++) {
          if (data[i][pkIndex] == id) {
            sheet.deleteRow(i + 1);
            clearCache();
            rowDeleted = true;

            if (typeof AuditRepository !== 'undefined' && AuditRepository.log) {
              AuditRepository.log({
                module: sheetName,
                action: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.AUDIT_ACTION.DELETE : 'DELETE',
                oldValue: { id: id },
                status: 'SUCCESS'
              });
            }
            break;
          }
        }
      } finally {
        releaseLock(lock);
      }

      return rowDeleted;
    }

    /**
     * Upserts a record: updates if existing matching filter/id is found, inserts otherwise.
     * 
     * @param {Object|string|number} filterOrId 
     * @param {Object} entityData 
     * @returns {Object} Saved or updated record.
     */
    function upsert(filterOrId, entityData) {
      let existing = null;
      if (typeof filterOrId === 'object' && filterOrId !== null) {
        existing = findOne(filterOrId);
      } else {
        existing = findById(filterOrId);
      }

      if (existing && existing[primaryKey]) {
        return update(existing[primaryKey], entityData);
      }
      return insert(entityData);
    }

    /**
     * Batch inserts multiple entity records into sheet using a single batch RPC write call.
     * 
     * @param {Array<Object>} recordsArray 
     * @returns {Array<Object>} Created records.
     */
    function batchInsert(recordsArray) {
      if (!recordsArray || !Array.isArray(recordsArray) || recordsArray.length === 0) return [];
      const sheet = openSheet(sheetName);
      const headerMap = getHeaderMap(sheetName);
      const headers = Object.keys(headerMap);
      if (headers.length === 0) {
        throw new Error(`[BaseRepository] Sheet '${sheetName}' contains no header metadata`);
      }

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

      const lock = beginLock(`lock_${sheetName}`);
      try {
        const startRow = sheet.getLastRow() + 1;
        batchWrite(sheetName, rowsToAppend, startRow, 1);
        clearCache();

        if (typeof AuditRepository !== 'undefined' && AuditRepository.log) {
          AuditRepository.log({
            module: sheetName,
            action: typeof RepositoryConstants !== 'undefined' ? RepositoryConstants.AUDIT_ACTION.INSERT : 'INSERT',
            newValue: { count: preparedRecords.length },
            status: 'SUCCESS'
          });
        }
      } finally {
        releaseLock(lock);
      }

      return preparedRecords;
    }

    /**
     * Batch updates multiple records.
     * 
     * @param {Array<Object>} recordsArray - Objects containing primary keys.
     * @returns {number} Updated count.
     */
    function batchUpdate(recordsArray) {
      if (!recordsArray || !Array.isArray(recordsArray) || recordsArray.length === 0) return 0;
      let count = 0;
      recordsArray.forEach(rec => {
        if (rec && rec[primaryKey]) {
          const res = update(rec[primaryKey], rec);
          if (res) count++;
        }
      });
      return count;
    }

    /**
     * Batch deletes records by primary key IDs.
     * 
     * @param {Array<string|number>} idsArray 
     * @param {boolean} [hardDelete=false] 
     * @returns {number} Deleted count.
     */
    function batchDelete(idsArray, hardDelete) {
      if (!idsArray || !Array.isArray(idsArray) || idsArray.length === 0) return 0;
      let count = 0;
      idsArray.forEach(id => {
        if (remove(id, hardDelete)) count++;
      });
      return count;
    }

    /**
     * Counts total matching records.
     * 
     * @param {Object|Function} [filter] 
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
      findWhere: findWhere,
      findById: findById,
      findOne: findOne,
      exists: exists,
      insert: insert,
      save: save,
      update: update,
      delete: remove,
      remove: remove,
      upsert: upsert,
      batchInsert: batchInsert,
      batchSave: batchInsert,
      batchUpdate: batchUpdate,
      batchDelete: batchDelete,
      count: count,
      beginLock: function (timeoutMs) { return beginLock(`lock_${sheetName}`, timeoutMs); },
      releaseLock: releaseLock,
      invalidateCache: clearCache
    };
  }

  return {
    openSpreadsheet: openSpreadsheet,
    openSheet: openSheet,
    getHeaderMap: getHeaderMap,
    batchRead: batchRead,
    batchWrite: batchWrite,
    beginLock: beginLock,
    releaseLock: releaseLock,
    getCached: getCached,
    setCached: setCached,
    invalidateCache: invalidateCache,
    validateHeader: validateHeader,
    create: create
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BaseRepository;
}
