/**
 * Body & Paint Management System (BPMS) - Repository Constants
 * 
 * Centralized constant definitions for the Data Layer, including Cache TTLs,
 * lock timeouts, transaction status codes, audit action types, and spreadsheet configurations.
 * 
 * @module RepositoryConstants
 */

const RepositoryConstants = (function () {
  'use strict';

  return Object.freeze({
    /**
     * Cache TTL Configurations (in seconds)
     */
    CACHE_TTL: {
      MASTER_DATA: 3600,     // 1 Hour for static master data (Users, Roles, Vendors)
      CONFIG_DATA: 7200,     // 2 Hours for system configuration settings
      LOOKUP_DATA: 1800,     // 30 Minutes for lookups (Process types, Damage types)
      JOB_DATA: 300,         // 5 Minutes for active jobs
      DASHBOARD_METRICS: 180, // 3 Minutes for dashboard aggregation
      SHORT_LIVED: 60        // 1 Minute for transient data
    },

    /**
     * LockService Timeout Configurations (in milliseconds)
     */
    LOCK_TIMEOUT: {
      DEFAULT: 10000,        // 10 Seconds
      CRITICAL_JOB: 15000,   // 15 Seconds
      MASTER_UPDATE: 20000,  // 20 Seconds
      TRANSACTION: 30000     // 30 Seconds
    },

    /**
     * Transaction Execution States
     */
    TRANSACTION_STATUS: {
      ACTIVE: 'ACTIVE',
      COMMITTED: 'COMMITTED',
      ROLLED_BACK: 'ROLLED_BACK',
      FAILED: 'FAILED'
    },

    /**
     * Audit Trail Action Types
     */
    AUDIT_ACTION: {
      INSERT: 'INSERT',
      UPDATE: 'UPDATE',
      DELETE: 'DELETE',
      LOGIN: 'LOGIN',
      LOGOUT: 'LOGOUT',
      FAILED_TRANSACTION: 'FAILED_TRANSACTION',
      PERMISSION_DENIED: 'PERMISSION_DENIED',
      SYSTEM_EVENT: 'SYSTEM_EVENT'
    },

    /**
     * Cache Strategy Storage Namespaces
     */
    CACHE_NAMESPACE: {
      GLOBAL: 'bpms_cache_',
      USER: 'bpms_user_cache_',
      REPO: 'bpms_repo_cache_'
    },

    /**
     * Maximum payload size allowed per CacheService entry in bytes (Apps Script limit is 100KB)
     */
    MAX_CACHE_VALUE_BYTES: 90000,

    /**
     * Standard Database Default Columns
     */
    DEFAULT_COLUMNS: {
      PRIMARY_KEY: 'id',
      CREATED_AT: 'createdAt',
      UPDATED_AT: 'updatedAt',
      IS_DELETED: 'isDeleted',
      STATUS: 'status'
    }
  });
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = RepositoryConstants;
}
