/**
 * Body & Paint Management System (BPMS) - FeatureFlags
 * 
 * Dynamic feature flag toggle mechanism stored in ScriptProperties or Config
 * without requiring code redeployments.
 * 
 * @module FeatureFlags
 */

const FeatureFlags = (function () {
  'use strict';

  const defaultFlags = {
    ENABLE_AI: true,
    ENABLE_DRIVE: true,
    ENABLE_VENDOR: true,
    ENABLE_NOTIFICATION: true,
    ENABLE_SMS: false,
    ENABLE_WHATSAPP: true,
    ENABLE_ANALYTICS: true,
    ENABLE_QR: true,
    ENABLE_PDF: true,
    ENABLE_IMPORT: true,
    ENABLE_EXPORT: true,
    ENABLE_AUDIT: true,
    ENABLE_CACHE: true
  };

  const runtimeOverrides = {};

  /**
   * Checks if a feature flag is enabled.
   */
  function isEnabled(flagName) {
    if (!flagName) return false;
    const normalized = String(flagName).toUpperCase().trim();

    // Check runtime overrides
    if (runtimeOverrides[normalized] !== undefined) {
      return Boolean(runtimeOverrides[normalized]);
    }

    // Check ScriptProperties
    if (typeof PropertiesService !== 'undefined' && PropertiesService.getScriptProperties) {
      try {
        const val = PropertiesService.getScriptProperties().getProperty(`FLAG_${normalized}`);
        if (val !== null && val !== undefined) {
          return val === 'true' || val === '1' || val === 'TRUE';
        }
      } catch (e) {
        // Fallback to defaults on error
      }
    }

    // Check Config
    if (typeof Config !== 'undefined' && Config.getProperty) {
      const val = Config.getProperty(`FLAG_${normalized}`, null);
      if (val !== null) {
        return val === 'true' || val === '1' || val === true;
      }
    }

    // Default value
    return defaultFlags[normalized] !== undefined ? defaultFlags[normalized] : false;
  }

  /**
   * Sets a feature flag dynamically in ScriptProperties and runtime cache.
   */
  function setFlag(flagName, value) {
    if (!flagName) return false;
    const normalized = String(flagName).toUpperCase().trim();
    const boolValue = Boolean(value);

    runtimeOverrides[normalized] = boolValue;

    if (typeof PropertiesService !== 'undefined' && PropertiesService.getScriptProperties) {
      try {
        PropertiesService.getScriptProperties().setProperty(`FLAG_${normalized}`, String(boolValue));
      } catch (e) {
        if (typeof Logger !== 'undefined' && Logger.warn) {
          Logger.warn(`[FeatureFlags] Failed to persist FLAG_${normalized}: ${e.message}`);
        }
      }
    }

    return boolValue;
  }

  /**
   * Returns a dictionary of all flag statuses.
   */
  function getAllFlags() {
    const flags = {};
    Object.keys(defaultFlags).forEach(flagName => {
      flags[flagName] = isEnabled(flagName);
    });
    return flags;
  }

  /**
   * Bulk overrides runtime feature flags.
   */
  function overrideFlags(flagMap) {
    if (flagMap && typeof flagMap === 'object') {
      Object.keys(flagMap).forEach(key => {
        setFlag(key, flagMap[key]);
      });
    }
    return getAllFlags();
  }

  return {
    isEnabled: isEnabled,
    setFlag: setFlag,
    getAllFlags: getAllFlags,
    overrideFlags: overrideFlags
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = FeatureFlags;
}
