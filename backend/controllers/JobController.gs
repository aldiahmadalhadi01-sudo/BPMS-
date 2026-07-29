/**
 * Body & Paint Management System (BPMS) - Job Controller
 * 
 * Handles Repair Job Lifecycle, Digital JPCB Kanban Board operations, Process Start/Finish/Stop/Resume,
 * Queue positioning, Waiting Parts, QC submission, and Delivery Readiness verification.
 * 
 * @module JobController
 */

const JobController = (function () {
  'use strict';

  /**
   * Helper to execute validator and throw ValidationError on error list.
   * @private
   */
  function runValidation(validatorFn, payload, errorMessage) {
    if (typeof validatorFn === 'function') {
      const errors = validatorFn(payload);
      if (errors && errors.length > 0) {
        BaseController.validationError(errors, errorMessage || 'Validation failed');
      }
    }
  }

  /**
   * GET /jpcb/board or action=jpcb/board
   * Returns current Digital JPCB board state grouped by production stages.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getBoard(req) {
    return BaseController.logExecution('JobController.getBoard', function () {
      const query = req.query || {};
      const data = DigitalJPCBService.getBoardView(query);
      return BaseController.success(data, 'Digital JPCB board retrieved successfully');
    });
  }

  /**
   * GET /jpcb/queue or action=jpcb/queue
   * Returns queue list of jobs waiting in a specific production stage.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getQueue(req) {
    return BaseController.logExecution('JobController.getQueue', function () {
      const query = req.query || {};
      const stageCode = query.stageCode || 'BUFFER';
      const queue = DigitalJPCBRepository.getJobsByQueue(stageCode);
      return BaseController.success(queue, `Queue for stage '${stageCode}' retrieved`);
    });
  }

  /**
   * GET /jpcb/timeline or action=jpcb/timeline
   * Returns Gantt timeline data across all active repair jobs.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function getTimeline(req) {
    return BaseController.logExecution('JobController.getTimeline', function () {
      const query = req.query || {};
      const data = DigitalJPCBService.getGanttView(query);
      return BaseController.success(data, 'Gantt timeline data retrieved successfully');
    });
  }

  /**
   * POST /jpcb/move-job or /jpcb/move
   * Moves job card to target stage or reorders card within stage queue.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function moveJob(req) {
    return BaseController.logExecution('JobController.moveJob', function () {
      const body = req.body || {};
      if (typeof JPCBValidator !== 'undefined') {
        runValidation(JPCBValidator.validateMoveJob, body, 'Move job validation failed');
      }
      const result = DigitalJPCBService.moveJob(body);
      return BaseController.success(result, result.message || 'Job card moved successfully');
    });
  }

  /**
   * POST /jpcb/start-process
   * Starts clock for a technician on a specific stage process.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function startProcess(req) {
    return BaseController.logExecution('JobController.startProcess', function () {
      const body = req.body || {};
      if (typeof JPCBValidator !== 'undefined') {
        runValidation(JPCBValidator.validateStartProcess, body, 'Start process validation failed');
      }
      const result = DigitalJPCBService.startProcess(body);
      return BaseController.success(result, `Stage '${result.processCode}' process started`);
    });
  }

  /**
   * POST /jpcb/finish-process
   * Completes active stage process and advances job to next stage.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function finishProcess(req) {
    return BaseController.logExecution('JobController.finishProcess', function () {
      const body = req.body || {};
      if (typeof JPCBValidator !== 'undefined') {
        runValidation(JPCBValidator.validateFinishProcess, body, 'Finish process validation failed');
      }
      const result = DigitalJPCBService.finishProcess(body);
      return BaseController.success(result, `Stage process finished. Next stage: '${result.nextStage || 'None'}'`);
    });
  }

  /**
   * POST /jpcb/stop-process
   * Pauses active stage work due to waiting parts, customer, or sublet hold.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function stopProcess(req) {
    return BaseController.logExecution('JobController.stopProcess', function () {
      const body = req.body || {};
      if (typeof JPCBValidator !== 'undefined') {
        runValidation(JPCBValidator.validateStopProcess, body, 'Stop process validation failed');
      }
      const result = DigitalJPCBService.stopProcess(body);
      return BaseController.success(result, `Job stop activated under '${result.stopReason}'`);
    });
  }

  /**
   * POST /jpcb/resume-process
   * Resumes paused stage work after hold reason is resolved.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function resumeProcess(req) {
    return BaseController.logExecution('JobController.resumeProcess', function () {
      const body = req.body || {};
      if (typeof JPCBValidator !== 'undefined') {
        runValidation(JPCBValidator.validateResumeProcess, body, 'Resume process validation failed');
      }
      const result = DigitalJPCBService.resumeProcess(body);
      return BaseController.success(result, `Job resumed. Total pause duration: ${result.stoppedHours} hours`);
    });
  }

  /**
   * POST /jpcb/waiting-part
   * Submits spare part requisition hold request.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function requestWaitingPart(req) {
    return BaseController.logExecution('JobController.requestWaitingPart', function () {
      const body = req.body || {};
      if (typeof JPCBValidator !== 'undefined') {
        runValidation(JPCBValidator.validateWaitingPart, body, 'Waiting part validation failed');
      }
      const result = DigitalJPCBService.requestWaitingPart(body);
      return BaseController.success(result, result.message || 'Waiting part request recorded');
    });
  }

  /**
   * POST /jpcb/qc-submit or /jpcb/qc
   * Submits Quality Control checklist inspection evaluation.
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function submitQC(req) {
    return BaseController.logExecution('JobController.submitQC', function () {
      const body = req.body || {};
      if (typeof JPCBValidator !== 'undefined') {
        runValidation(JPCBValidator.validateQCSubmit, body, 'QC submission validation failed');
      }
      const result = DigitalJPCBService.submitQC(body);
      return BaseController.success(result, result.message || 'QC evaluation submitted successfully');
    });
  }

  /**
   * GET/POST /jpcb/delivery-ready
   * Checks if job meets all delivery requirements (final QC passed, payments cleared, photos uploaded).
   * 
   * @param {Object} req - Request object.
   * @returns {Object} Standardized API Success Response.
   */
  function checkDeliveryReadiness(req) {
    return BaseController.logExecution('JobController.checkDeliveryReadiness', function () {
      const params = BaseController.extractRequest(req);
      const jobId = params.jobId;

      if (Utils.isEmpty(jobId)) {
        BaseController.fail("Missing required parameter 'jobId'", 400, 'MISSING_PARAM');
      }

      const result = DigitalJPCBService.checkDeliveryReadiness(jobId);
      return BaseController.success(result, result.message || 'Delivery readiness check evaluated');
    });
  }

  return {
    getBoard: getBoard,
    getQueue: getQueue,
    getTimeline: getTimeline,
    moveJob: moveJob,
    startProcess: startProcess,
    finishProcess: finishProcess,
    stopProcess: stopProcess,
    resumeProcess: resumeProcess,
    requestWaitingPart: requestWaitingPart,
    submitQC: submitQC,
    checkDeliveryReadiness: checkDeliveryReadiness
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobController;
}
