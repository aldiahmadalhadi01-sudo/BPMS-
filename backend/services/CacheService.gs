/**
 * CacheService.gs
 * Wrapper around Google Apps Script ScriptCache
 */

var CacheService = (function() {
  var cache = CacheService.getScriptCache();

  function get(key) {
    var raw = cache.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return raw;
    }
  }

  function set(key, value, ttlSec) {
    ttlSec = ttlSec || 300;
    cache.put(key, JSON.stringify(value), ttlSec);
  }

  function remove(key) {
    cache.remove(key);
  }

  return {
    get: get,
    set: set,
    remove: remove
  };
})();
