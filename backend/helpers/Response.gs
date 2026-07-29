/**
 * Body & Paint Management System (BPMS) - Response Helper
 * 
 * Generates standardized JSON HTTP response payloads and Google Apps Script TextOutput
 * objects conforming strictly to BPMS API Specification (docs/07_API_SPEC.md).
 * 
 * @module Response
 */

const Response = (function () {
  'use strict';

  /**
   * Generates standard metadata envelope for API responses.
   * Why: Ensures request tracing, execution timestamps, and API version consistency.
   * 
   * @private
   * @param {string} [requestId] - Unique request identifier.
   * @returns {Object} Metadata object.
   */
  function buildMeta(requestId) {
    return {
      requestId: requestId || Utils.generateRequestId(),
      timestamp: new Date().toISOString(),
      version: Config.DEFAULTS.APP_VERSION
    };
  }

  /**
   * Constructs a raw standardized JSON API envelope.
   * Why: Unifies response structure across all API endpoints.
   * 
   * @param {boolean} success - Operation success flag.
   * @param {number} statusCode - HTTP status code.
   * @param {string} message - Human-readable status message.
   * @param {Object|Array|null} data - Payload data.
   * @param {Object|null} error - Structured error details object.
   * @param {Object} [metaOverride] - Optional metadata overrides.
   * @returns {Object} Structured response object.
   */
  function json(success, statusCode, message, data, error, metaOverride) {
    const responseObj = {
      success: Boolean(success),
      statusCode: statusCode || Config.HTTP_STATUS.OK,
      message: message || (success ? 'Success' : 'Error'),
      data: data !== undefined ? data : null,
      error: error || null,
      meta: Object.assign(buildMeta(metaOverride ? metaOverride.requestId : null), metaOverride || {})
    };
    return responseObj;
  }

  /**
   * Wraps an envelope object into Google Apps Script ContentService TextOutput object.
   * Why: Required by Web App endpoints (doGet/doPost) to send HTTP JSON responses.
   * 
   * @param {Object} responseObj - Standard response envelope object.
   * @returns {GoogleAppsScript.Content.TextOutput} Formatted JSON TextOutput.
   */
  function createOutput(responseObj) {
    const jsonString = JSON.stringify(responseObj);
    return ContentService.createTextOutput(jsonString)
      .setMimeType(ContentService.MimeType.JSON);
  }

  /**
   * Creates a standard HTTP 200/201 Success Response.
   * Why: Streamlines successful controller method outputs.
   * 
   * @param {Object|Array} data - Payload data.
   * @param {string} [message="Success"] - Operation description.
   * @param {number} [statusCode=200] - HTTP status code.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Response envelope object.
   */
  function success(data, message, statusCode, meta) {
    return json(
      true,
      statusCode || Config.HTTP_STATUS.OK,
      message || 'Success',
      data,
      null,
      meta
    );
  }

  /**
   * Creates a standard Paginated Success Response.
   * Why: Provides uniform pagination metadata for list queries.
   * 
   * @param {Array} items - Array of page items.
   * @param {Object} pagination - Pagination metadata.
   * @param {number} pagination.page - Current page number.
   * @param {number} pagination.pageSize - Items per page.
   * @param {number} pagination.totalItems - Total items in collection.
   * @param {number} pagination.totalPages - Total pages count.
   * @param {boolean} pagination.hasNextPage - Has next page flag.
   * @param {boolean} pagination.hasPrevPage - Has previous page flag.
   * @param {string} [message="Success"] - Operation description.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Response envelope with pagination wrapper.
   */
  function paginatedSuccess(items, pagination, message, meta) {
    const envelope = json(
      true,
      Config.HTTP_STATUS.OK,
      message || 'Success',
      items || [],
      null,
      meta
    );
    envelope.pagination = {
      page: pagination.page || 1,
      pageSize: pagination.pageSize || Config.DEFAULTS.DEFAULT_PAGE_SIZE,
      totalItems: pagination.totalItems || 0,
      totalPages: pagination.totalPages || 0,
      hasNextPage: Boolean(pagination.hasNextPage),
      hasPrevPage: Boolean(pagination.hasPrevPage)
    };
    return envelope;
  }

  /**
   * Creates a standard Error Response.
   * Why: Centralizes error structure generation.
   * 
   * @param {string} message - Top level error description.
   * @param {Array|Object|null} [details=null] - Fine-grained field errors or context.
   * @param {number} [statusCode=500] - HTTP status code.
   * @param {string} [errorCode="INTERNAL_SERVER_ERROR"] - Standard business error code.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Response envelope object.
   */
  function error(message, details, statusCode, errorCode, meta) {
    const errorObj = {
      code: errorCode || Config.ERROR_CODES.INTERNAL_SERVER_ERROR,
      message: message || 'An unexpected error occurred',
      details: details || null
    };
    return json(
      false,
      statusCode || Config.HTTP_STATUS.INTERNAL_SERVER_ERROR,
      message || 'Error',
      null,
      errorObj,
      meta
    );
  }

  /**
   * Creates a 400 Bad Request / Validation Error response.
   * Why: Standardizes validation failure messages from input validators.
   * 
   * @param {Array<Object>} details - Validation error array [{field, message}].
   * @param {string} [message="Validation failed"] - Top level message.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Validation error response object.
   */
  function validationError(details, message, meta) {
    return error(
      message || 'Validation failed',
      details,
      Config.HTTP_STATUS.BAD_REQUEST,
      Config.ERROR_CODES.VALIDATION_ERROR,
      meta
    );
  }

  /**
   * Creates a 401 Unauthorized response.
   * Why: Handles missing or expired JWT tokens consistently.
   * 
   * @param {string} [message="Unauthorized access"] - Error details.
   * @param {string} [code="AUTH_INVALID_TOKEN"] - Error code.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Response object.
   */
  function unauthorized(message, code, meta) {
    return error(
      message || 'Unauthorized access',
      null,
      Config.HTTP_STATUS.UNAUTHORIZED,
      code || Config.ERROR_CODES.AUTH_INVALID_TOKEN,
      meta
    );
  }

  /**
   * Creates a 403 Forbidden response.
   * Why: Enforces RBAC privilege denial responses.
   * 
   * @param {string} [message="Forbidden action"] - Error details.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Response object.
   */
  function forbidden(message, meta) {
    return error(
      message || 'Forbidden action: insufficient permissions',
      null,
      Config.HTTP_STATUS.FORBIDDEN,
      Config.ERROR_CODES.AUTH_INSUFFICIENT_ROLE,
      meta
    );
  }

  /**
   * Creates a 404 Not Found response.
   * Why: Handles missing entity lookups.
   * 
   * @param {string} [message="Resource not found"] - Error details.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Response object.
   */
  function notFound(message, meta) {
    return error(
      message || 'Resource not found',
      null,
      Config.HTTP_STATUS.NOT_FOUND,
      Config.ERROR_CODES.RESOURCE_NOT_FOUND,
      meta
    );
  }

  /**
   * Creates a 409 Conflict response.
   * Why: Indicates unique constraint breaches or active duplicate state conflicts.
   * 
   * @param {string} message - Conflict explanation.
   * @param {string} [code="DUPLICATE_ENTRY"] - Error code.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Response object.
   */
  function conflict(message, code, meta) {
    return error(
      message || 'Resource conflict',
      null,
      Config.HTTP_STATUS.CONFLICT,
      code || Config.ERROR_CODES.DUPLICATE_ENTRY,
      meta
    );
  }

  /**
   * Creates a 422 Unprocessable Entity response.
   * Why: Represents business rule failures (e.g. unpassed QC gates, stall capacity full).
   * 
   * @param {string} message - Business rule violation message.
   * @param {string} errorCode - Business error code.
   * @param {Array|Object} [details] - Violation context details.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Response object.
   */
  function unprocessableEntity(message, errorCode, details, meta) {
    return error(
      message || 'Business rule constraint violation',
      details,
      Config.HTTP_STATUS.UNPROCESSABLE_ENTITY,
      errorCode || Config.ERROR_CODES.VALIDATION_ERROR,
      meta
    );
  }

  /**
   * Creates a 500 Internal Server Error response.
   * Why: Safely encapsulates unhandled backend exceptions without leaking internal stack traces.
   * 
   * @param {string} message - Safe public message.
   * @param {Error|string} [err] - Exception details logged internally.
   * @param {Object} [meta] - Request metadata.
   * @returns {Object} Response object.
   */
  function serverError(message, err, meta) {
    if (err) {
      Logger.error('Unhandled Server Exception: ' + (err.message || String(err)), {
        stack: err.stack || String(err)
      });
    }
    return error(
      message || 'An internal system error occurred',
      null,
      Config.HTTP_STATUS.INTERNAL_SERVER_ERROR,
      Config.ERROR_CODES.INTERNAL_SERVER_ERROR,
      meta
    );
  }

  return {
    json: json,
    createOutput: createOutput,
    success: success,
    paginatedSuccess: paginatedSuccess,
    error: error,
    validationError: validationError,
    unauthorized: unauthorized,
    forbidden: forbidden,
    notFound: notFound,
    conflict: conflict,
    unprocessableEntity: unprocessableEntity,
    serverError: serverError
  };
})();
