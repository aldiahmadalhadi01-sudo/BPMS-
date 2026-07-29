/**
 * Body & Paint Management System (BPMS) - Rate Limiter Middleware
 * 
 * Enforces sliding window API rate limiting using CacheService to protect backend endpoints
 * from denial-of-service, automated scraping, or quota exhaustion.
 * 
 * @module RateLimiter
 */

const RateLimiter = (function () {
  'use strict';

  const DEFAULT_MAX_REQUESTS = 100;
  const DEFAULT_WINDOW_SECONDS = 60; // 1 minute window
  const RATE_PREFIX = 'BPMS_RATELIMIT_';

  /**
   * Evaluates request rate limit for a given tracking key using a sliding window counter.
   * 
   * @param {string} key - Identifier (client IP, user ID, or token).
   * @param {number} [maxRequests=100] - Allowed maximum requests per window.
   * @param {number} [windowSeconds=60] - Sliding window duration in seconds.
   * @returns {Object} { allowed: boolean, currentCount: number, limit: number, resetSeconds: number }
   */
  function checkRateLimit(key, maxRequests, windowSeconds) {
    const limit = typeof maxRequests === 'number' ? maxRequests : DEFAULT_MAX_REQUESTS;
    const windowSec = typeof windowSeconds === 'number' ? windowSeconds : DEFAULT_WINDOW_SECONDS;

    const cacheKey = RATE_PREFIX + key;
    const now = Math.floor(Date.now() / 1000);

    let record = null;
    try {
      const cached = CacheService.get(cacheKey);
      if (cached) {
        record = JSON.parse(cached);
      }
    } catch (e) {
      Logger.warn('[RateLimiter] Cache retrieval issue: ' + e.message);
    }

    if (!record || (now - record.startTime) >= windowSec) {
      // Start new window
      record = {
        startTime: now,
        count: 1
      };
      CacheService.put(cacheKey, JSON.stringify(record), windowSec);
      return {
        allowed: true,
        currentCount: 1,
        limit: limit,
        resetSeconds: windowSec
      };
    }

    record.count += 1;
    const remainingSeconds = windowSec - (now - record.startTime);
    CacheService.put(cacheKey, JSON.stringify(record), remainingSeconds > 0 ? remainingSeconds : 1);

    const isAllowed = record.count <= limit;

    if (!isAllowed) {
      Logger.warn(`[RateLimiter] Rate limit exceeded for key '${key}': ${record.count}/${limit} requests`);
    }

    return {
      allowed: isAllowed,
      currentCount: record.count,
      limit: limit,
      resetSeconds: remainingSeconds
    };
  }

  /**
   * Router/Middleware handler wrapper.
   * 
   * @param {Object} req - Request object.
   * @returns {Object|null} Throws or returns 429 error response if limit breached, or null if allowed.
   */
  function middleware(req) {
    const callerId = (req && req.userId) || (req && req.ipAddress) || (req && req.query && req.query.apiKey) || 'GLOBAL_CLIENT';
    const limit = Config.getProperty('RATE_LIMIT_PER_MIN', DEFAULT_MAX_REQUESTS);

    const result = checkRateLimit(callerId, Number(limit), 60);

    if (!result.allowed) {
      throw new Error(`429: Too Many Requests. Rate limit of ${result.limit} requests per minute exceeded. Try again in ${result.resetSeconds} seconds.`);
    }

    return null; // Allowed, continue pipeline
  }

  return {
    checkRateLimit: checkRateLimit,
    middleware: middleware
  };
})();
