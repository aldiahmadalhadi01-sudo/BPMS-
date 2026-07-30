/**
 * Body & Paint Management System (BPMS) - Cache Strategy Repository
 * 
 * Centralized caching subsystem utilizing Google Apps Script CacheService.
 * Manages Cache-Aside pattern for master tables (User, Vendor, Process, Damage, Stall, Config).
 * Supports automatic chunking for payloads larger than 90KB, auto serialization/deserialization,
 * TTL configuration, and bulk namespace invalidation.
 * 
 * @module CacheRepository
 */

const CacheRepository = (function () {
  'use strict';

  const MAX_CHUNK_SIZE = typeof RepositoryConstants !== 'undefined'
    ? RepositoryConstants.MAX_CACHE_VALUE_BYTES
    : 90000;

  /**
   * Returns Google Apps Script Cache handle.
   * @private
   */
  function getCache() {
    if (typeof CacheService !== 'undefined' && CacheService.getScriptCache) {
      return CacheService.getScriptCache();
    }
    return null;
  }

  /**
   * Stores value into CacheService with support for multi-chunk payloads.
   * 
   * @param {string} key - Target cache key.
   * @param {*} value - Value object, array, or primitive.
   * @param {number} [ttlSeconds=600] - Expiration TTL in seconds.
   */
  function put(key, value, ttlSeconds) {
    if (!key || value === undefined || value === null) return;
    const cache = getCache();
    if (!cache) return;

    const ttl = typeof ttlSeconds === 'number' ? ttlSeconds : 600;

    try {
      const jsonString = typeof Utils !== 'undefined' && Utils.safeJsonStringify
        ? Utils.safeJsonStringify(value)
        : JSON.stringify(value);

      if (jsonString.length <= MAX_CHUNK_SIZE) {
        cache.put(key, jsonString, ttl);
        return;
      }

      // Payload exceeds single chunk size -> Chunk payload
      const totalChunks = Math.ceil(jsonString.length / MAX_CHUNK_SIZE);
      const manifest = {
        isChunked: true,
        totalChunks: totalChunks,
        totalSize: jsonString.length
      };

      cache.put(key, JSON.stringify(manifest), ttl);

      for (let i = 0; i < totalChunks; i++) {
        const chunkStr = jsonString.substring(i * MAX_CHUNK_SIZE, (i + 1) * MAX_CHUNK_SIZE);
        cache.put(`${key}_chunk_${i}`, chunkStr, ttl);
      }
    } catch (err) {
      if (typeof Logger !== 'undefined' && Logger.warn) {
        Logger.warn(`[CacheRepository] Cache put error for key '${key}': ${err.message}`);
      }
    }
  }

  /**
   * Retrieves and reconstructs value from CacheService.
   * 
   * @param {string} key - Cache key.
   * @returns {*} Reconstructed data object or null if cache miss.
   */
  function get(key) {
    if (!key) return null;
    const cache = getCache();
    if (!cache) return null;

    try {
      const raw = cache.get(key);
      if (!raw) return null;

      const parsed = typeof Utils !== 'undefined' && Utils.safeJsonParse
        ? Utils.safeJsonParse(raw, null)
        : JSON.parse(raw);

      if (!parsed) return null;

      // Handle Chunked Cache Reassembly
      if (parsed && typeof parsed === 'object' && parsed.isChunked === true) {
        let assembled = '';
        for (let i = 0; i < parsed.totalChunks; i++) {
          const chunkStr = cache.get(`${key}_chunk_${i}`);
          if (!chunkStr) {
            // Missing chunk -> Cache miss
            return null;
          }
          assembled += chunkStr;
        }

        return typeof Utils !== 'undefined' && Utils.safeJsonParse
          ? Utils.safeJsonParse(assembled, null)
          : JSON.parse(assembled);
      }

      return parsed;
    } catch (err) {
      if (typeof Logger !== 'undefined' && Logger.warn) {
        Logger.warn(`[CacheRepository] Cache get error for key '${key}': ${err.message}`);
      }
      return null;
    }
  }

  /**
   * Removes cached entry and its chunks.
   * 
   * @param {string} key 
   */
  function remove(key) {
    if (!key) return;
    const cache = getCache();
    if (!cache) return;

    try {
      const raw = cache.get(key);
      if (raw) {
        const parsed = typeof Utils !== 'undefined' && Utils.safeJsonParse
          ? Utils.safeJsonParse(raw, null)
          : null;

        if (parsed && parsed.isChunked) {
          for (let i = 0; i < parsed.totalChunks; i++) {
            cache.remove(`${key}_chunk_${i}`);
          }
        }
      }
      cache.remove(key);
    } catch (err) {
      // Ignore cache remove error
    }
  }

  /**
   * Removes multiple keys from CacheService.
   * 
   * @param {Array<string>} keys 
   */
  function removeAll(keys) {
    if (!keys || !Array.isArray(keys)) return;
    keys.forEach(k => remove(k));
  }

  /**
   * Invalidates all cache keys for a specific master table.
   * 
   * @param {string} sheetName 
   */
  function invalidateSheet(sheetName) {
    if (!sheetName) return;
    const ns = typeof RepositoryConstants !== 'undefined'
      ? RepositoryConstants.CACHE_NAMESPACE.REPO
      : 'bpms_repo_cache_';
    remove(`${ns}${sheetName}`);
  }

  return {
    put: put,
    get: get,
    remove: remove,
    removeAll: removeAll,
    invalidateSheet: invalidateSheet
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = CacheRepository;
}
