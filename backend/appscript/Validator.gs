/**
 * Body & Paint Management System (BPMS) - Central Payload & Input Validator
 * 
 * Provides rule-based schema validation for client request payloads, enforcing type
 * checks, required fields, regular expressions, ranges, enums, and domain data integrity.
 * Returns structured validation error arrays compliant with Response.validationError().
 * 
 * @module Validator
 */

const Validator = (function () {
  'use strict';

  /**
   * Enterprise Regex Patterns for domain entity validation.
   * @type {Readonly<Object<string, RegExp>>}
   */
  const PATTERNS = Object.freeze({
    EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
    PHONE_E164: /^\+?[1-9]\d{1,14}$/,
    VIN_17: /^[A-HJ-NPR-Z0-9]{17}$/i, // 17-char VIN excluding I, O, Q
    POLICE_PLATE: /^[A-Z]{1,2}\s?\d{1,4}\s?[A-Z]{1,3}$/i, // Indonesian vehicle license plate format
    UUID_OR_ID: /^[a-zA-Z0-9_-]{3,64}$/,
    ISO_DATE: /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?)?$/
  });

  /**
   * Individual Rule Evaluators.
   * @private
   */
  const RuleEvaluators = {
    /**
     * Required field check.
     */
    required: function (value, isRequired, fieldName) {
      if (isRequired && Utils.isEmpty(value)) {
        return `${fieldName} is required`;
      }
      return null;
    },

    /**
     * Data type validation ('string', 'number', 'integer', 'boolean', 'array', 'object', 'date').
     */
    type: function (value, expectedType, fieldName) {
      if (Utils.isEmpty(value)) return null; // Skip type check if empty (handled by required)

      switch (expectedType.toLowerCase()) {
        case 'string':
          if (typeof value !== 'string') return `${fieldName} must be a string`;
          break;
        case 'number':
          if (typeof value !== 'number' || isNaN(value)) return `${fieldName} must be a valid number`;
          break;
        case 'integer':
          if (typeof value !== 'number' || !Number.isInteger(value)) return `${fieldName} must be an integer`;
          break;
        case 'boolean':
          if (typeof value !== 'boolean') return `${fieldName} must be a boolean`;
          break;
        case 'array':
          if (!Array.isArray(value)) return `${fieldName} must be an array`;
          break;
        case 'object':
          if (typeof value !== 'object' || value === null || Array.isArray(value)) return `${fieldName} must be an object`;
          break;
        case 'date':
          if (!Utils.parseIsoDate(value)) return `${fieldName} must be a valid ISO date string`;
          break;
        default:
          break;
      }
      return null;
    },

    /**
     * String length constraints.
     */
    length: function (value, ruleValue, fieldName, ruleName) {
      if (Utils.isEmpty(value) || typeof value !== 'string') return null;
      if (ruleName === 'minLength' && value.length < ruleValue) {
        return `${fieldName} must be at least ${ruleValue} characters long`;
      }
      if (ruleName === 'maxLength' && value.length > ruleValue) {
        return `${fieldName} cannot exceed ${ruleValue} characters`;
      }
      return null;
    },

    /**
     * Numeric range constraints.
     */
    range: function (value, ruleValue, fieldName, ruleName) {
      if (Utils.isEmpty(value) || typeof value !== 'number') return null;
      if (ruleName === 'min' && value < ruleValue) {
        return `${fieldName} must be at least ${ruleValue}`;
      }
      if (ruleName === 'max' && value > ruleValue) {
        return `${fieldName} cannot exceed ${ruleValue}`;
      }
      return null;
    },

    /**
     * Array length / min items constraints.
     */
    arrayRange: function (value, ruleValue, fieldName, ruleName) {
      if (!Array.isArray(value)) return null;
      if (ruleName === 'minItems' && value.length < ruleValue) {
        return `${fieldName} must contain at least ${ruleValue} items`;
      }
      if (ruleName === 'maxItems' && value.length > ruleValue) {
        return `${fieldName} cannot contain more than ${ruleValue} items`;
      }
      return null;
    },

    /**
     * Allowed enum values check.
     */
    enum: function (value, allowedValues, fieldName) {
      if (Utils.isEmpty(value)) return null;
      if (!Array.isArray(allowedValues) || allowedValues.indexOf(value) === -1) {
        return `${fieldName} must be one of: [${allowedValues.join(', ')}]`;
      }
      return null;
    },

    /**
     * Pattern / Regex match rule.
     */
    pattern: function (value, patternKeyOrRegex, fieldName) {
      if (Utils.isEmpty(value) || typeof value !== 'string') return null;
      
      let regex = patternKeyOrRegex;
      if (typeof patternKeyOrRegex === 'string' && PATTERNS[patternKeyOrRegex]) {
        regex = PATTERNS[patternKeyOrRegex];
      }

      if (regex instanceof RegExp && !regex.test(value)) {
        return `${fieldName} format is invalid`;
      }
      return null;
    }
  };

  /**
   * Validates a target data payload object against a declarative validation schema.
   * Why: Centralized, reusable validation runner returning structured field error arrays.
   * 
   * @param {Object} data - Plain JavaScript input payload object.
   * @param {Object} schema - Declarative field validation rules schema.
   * @returns {Array<Object>} List of structured field errors [{field, message}].
   */
  function validate(data, schema) {
    data = data || {};
    schema = schema || {};
    const errors = [];

    Object.keys(schema).forEach(field => {
      const rules = schema[field] || {};
      const fieldValue = data[field];

      // 1. Check Required
      if (rules.required !== undefined) {
        const reqErr = RuleEvaluators.required(fieldValue, rules.required, field);
        if (reqErr) {
          errors.push({ field: field, message: reqErr });
          return; // Skip further rule evaluations if missing required field
        }
      }

      // 2. Check Type
      if (rules.type) {
        const typeErr = RuleEvaluators.type(fieldValue, rules.type, field);
        if (typeErr) {
          errors.push({ field: field, message: typeErr });
          return;
        }
      }

      // 3. Check Length
      if (rules.minLength !== undefined) {
        const minLenErr = RuleEvaluators.length(fieldValue, rules.minLength, field, 'minLength');
        if (minLenErr) errors.push({ field: field, message: minLenErr });
      }
      if (rules.maxLength !== undefined) {
        const maxLenErr = RuleEvaluators.length(fieldValue, rules.maxLength, field, 'maxLength');
        if (maxLenErr) errors.push({ field: field, message: maxLenErr });
      }

      // 4. Check Range (min / max)
      if (rules.min !== undefined) {
        const minErr = RuleEvaluators.range(fieldValue, rules.min, field, 'min');
        if (minErr) errors.push({ field: field, message: minErr });
      }
      if (rules.max !== undefined) {
        const maxErr = RuleEvaluators.range(fieldValue, rules.max, field, 'max');
        if (maxErr) errors.push({ field: field, message: maxErr });
      }

      // 5. Check Array Items Range
      if (rules.minItems !== undefined) {
        const minItemsErr = RuleEvaluators.arrayRange(fieldValue, rules.minItems, field, 'minItems');
        if (minItemsErr) errors.push({ field: field, message: minItemsErr });
      }
      if (rules.maxItems !== undefined) {
        const maxItemsErr = RuleEvaluators.arrayRange(fieldValue, rules.maxItems, field, 'maxItems');
        if (maxItemsErr) errors.push({ field: field, message: maxItemsErr });
      }

      // 6. Check Enum
      if (rules.enum) {
        const enumErr = RuleEvaluators.enum(fieldValue, rules.enum, field);
        if (enumErr) errors.push({ field: field, message: enumErr });
      }

      // 7. Check Pattern
      if (rules.pattern) {
        const patternErr = RuleEvaluators.pattern(fieldValue, rules.pattern, field);
        if (patternErr) errors.push({ field: field, message: patternErr });
      }

      // 8. Custom validation function callback
      if (typeof rules.custom === 'function') {
        try {
          const customErr = rules.custom(fieldValue, data);
          if (customErr) {
            errors.push({ field: field, message: customErr });
          }
        } catch (e) {
          errors.push({ field: field, message: `Custom validation failed: ${e.message}` });
        }
      }
    });

    return errors;
  }

  return {
    PATTERNS: PATTERNS,
    validate: validate
  };
})();
