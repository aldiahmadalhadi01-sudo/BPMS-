/**
 * Body & Paint Management System (BPMS) - JobDomainService
 * 
 * Domain Service orchestrating Work Order lifecycle business logic,
 * repository persistence, and domain event dispatches.
 * 
 * @module JobDomainService
 */

const JobDomainService = (function () {
  'use strict';

  function getRepository() {
    if (typeof JobRepository !== 'undefined') return JobRepository;
    if (typeof BaseRepository !== 'undefined') {
      const sheetName = typeof Config !== 'undefined' && Config.SHEETS ? Config.SHEETS.JOBS || 'JOBS' : 'JOBS';
      return BaseRepository.create(sheetName, 'jobId');
    }
    throw new Error('[JobDomainService] Neither JobRepository nor BaseRepository is available');
  }

  /**
   * Creates a new Work Order / Job.
   * 
   * @param {Object} rawRequest 
   * @returns {Object} JobResponse DTO
   */
  function createJob(rawRequest) {
    if (typeof JobCreateRequest === 'undefined') throw new Error('JobCreateRequest required');
    if (typeof JobMapper === 'undefined') throw new Error('JobMapper required');

    const requestDTO = JobCreateRequest.create(rawRequest);
    const jobEntity = JobMapper.requestToEntity(requestDTO);

    // Persist via repository
    const repo = getRepository();
    const row = JobMapper.entityToRow(jobEntity);

    if (typeof repo.saveJob === 'function') {
      repo.saveJob(row);
    } else {
      repo.save(row);
    }

    const responseDTO = JobMapper.entityToResponse(jobEntity);

    // Publish Domain Event
    if (typeof JobEvents !== 'undefined' && typeof EventDispatcher !== 'undefined') {
      const evt = JobEvents.createJobCreatedEvent(responseDTO, requestDTO.saUserId);
      EventDispatcher.dispatchEvent(evt);
    }

    return responseDTO;
  }

  /**
   * Advances a job to a new stage in Digital JPCB.
   * 
   * @param {Object} rawRequest 
   * @returns {Object} JobResponse DTO
   */
  function moveJobStage(rawRequest) {
    if (typeof JobMoveRequest === 'undefined') throw new Error('JobMoveRequest required');
    if (typeof JobMapper === 'undefined') throw new Error('JobMapper required');

    const moveReq = JobMoveRequest.create(rawRequest);
    const repo = getRepository();

    const existingRow = typeof repo.findByJobNo === 'function' ? repo.findByJobNo(moveReq.jobId) : repo.findById(moveReq.jobId);
    if (!existingRow) {
      throw new Error(`[JobDomainService] Job '${moveReq.jobId}' not found`);
    }

    const jobEntity = JobMapper.rowToEntity(existingRow);
    const transition = jobEntity.moveToStage(moveReq.toStage, moveReq.actorId, moveReq.remarks);

    const updatedRow = JobMapper.entityToRow(jobEntity);
    if (typeof repo.saveJob === 'function') {
      repo.saveJob(updatedRow);
    } else {
      repo.save(updatedRow);
    }

    const responseDTO = JobMapper.entityToResponse(jobEntity);

    // Publish Domain Event
    if (typeof JobEvents !== 'undefined' && typeof EventDispatcher !== 'undefined') {
      const evt = JobEvents.createJobMovedEvent(transition.jobId, transition.fromStage, transition.toStage, transition.actorId, moveReq.remarks);
      EventDispatcher.dispatchEvent(evt);

      if (transition.toStage === 'DELIVERED') {
        const compEvt = JobEvents.createJobCompletedEvent(transition.jobId, transition.actorId);
        EventDispatcher.dispatchEvent(compEvt);
      }
    }

    return responseDTO;
  }

  /**
   * Stops/holds a job.
   * 
   * @param {string} jobId 
   * @param {string} reason 
   * @param {string} actorId 
   * @returns {Object} JobResponse DTO
   */
  function stopJob(jobId, reason, actorId) {
    if (!jobId) throw new Error('[JobDomainService] jobId required to stop job');
    const repo = getRepository();

    const existingRow = typeof repo.findByJobNo === 'function' ? repo.findByJobNo(jobId) : repo.findById(jobId);
    if (!existingRow) throw new Error(`[JobDomainService] Job '${jobId}' not found`);

    const jobEntity = JobMapper.rowToEntity(existingRow);
    jobEntity.stopJob(reason, actorId);

    const updatedRow = JobMapper.entityToRow(jobEntity);
    if (typeof repo.saveJob === 'function') {
      repo.saveJob(updatedRow);
    } else {
      repo.save(updatedRow);
    }

    const responseDTO = JobMapper.entityToResponse(jobEntity);

    if (typeof JobEvents !== 'undefined' && typeof EventDispatcher !== 'undefined') {
      const evt = JobEvents.createJobStoppedEvent(jobId, reason, actorId);
      EventDispatcher.dispatchEvent(evt);
    }

    return responseDTO;
  }

  /**
   * Resumes a stopped job.
   * 
   * @param {string} jobId 
   * @param {string} actorId 
   * @returns {Object} JobResponse DTO
   */
  function resumeJob(jobId, actorId) {
    if (!jobId) throw new Error('[JobDomainService] jobId required to resume job');
    const repo = getRepository();

    const existingRow = typeof repo.findByJobNo === 'function' ? repo.findByJobNo(jobId) : repo.findById(jobId);
    if (!existingRow) throw new Error(`[JobDomainService] Job '${jobId}' not found`);

    const jobEntity = JobMapper.rowToEntity(existingRow);
    jobEntity.resumeJob(actorId);

    const updatedRow = JobMapper.entityToRow(jobEntity);
    if (typeof repo.saveJob === 'function') {
      repo.saveJob(updatedRow);
    } else {
      repo.save(updatedRow);
    }

    const responseDTO = JobMapper.entityToResponse(jobEntity);

    if (typeof JobEvents !== 'undefined' && typeof EventDispatcher !== 'undefined') {
      const evt = JobEvents.createJobResumedEvent(jobId, actorId);
      EventDispatcher.dispatchEvent(evt);
    }

    return responseDTO;
  }

  /**
   * Retrieves a job by ID or Work Order Number.
   * 
   * @param {string} jobId 
   * @returns {Object} JobResponse DTO
   */
  function getJobById(jobId) {
    if (!jobId) return null;
    const repo = getRepository();
    const row = typeof repo.findByJobNo === 'function' ? repo.findByJobNo(jobId) : repo.findById(jobId);
    if (!row) return null;

    const entity = JobMapper.rowToEntity(row);
    return JobMapper.entityToResponse(entity);
  }

  /**
   * Lists active jobs.
   * 
   * @returns {Array<Object>} List of JobResponse DTOs
   */
  function getActiveJobs() {
    const repo = getRepository();
    const rows = typeof repo.findAll === 'function' ? repo.findAll() : [];
    const activeEntities = rows.map(JobMapper.rowToEntity).filter(Boolean).filter(entity => {
      const stage = entity.getCurrentStage();
      return stage !== 'DELIVERED';
    });

    return activeEntities.map(JobMapper.entityToResponse);
  }

  return {
    createJob: createJob,
    moveJobStage: moveJobStage,
    stopJob: stopJob,
    resumeJob: resumeJob,
    getJobById: getJobById,
    getActiveJobs: getActiveJobs
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = JobDomainService;
}
