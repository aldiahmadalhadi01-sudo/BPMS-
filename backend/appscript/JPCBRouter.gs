/**
 * Body & Paint Management System (BPMS) - JPCB Router
 * 
 * Registers Digital JPCB API routes with the central Router dispatcher.
 * Delegates execution to JobController.
 * 
 * @module JPCBRouter
 */

const JPCBRouter = (function () {
  'use strict';

  function init() {
    // 1. GET /jpcb/board or action=jpcb/board
    Router.get('jpcb/board', JobController.getBoard);

    // 2. GET /jpcb/queue or action=jpcb/queue
    Router.get('jpcb/queue', JobController.getQueue);

    // 3. GET /jpcb/timeline or action=jpcb/timeline
    Router.get('jpcb/timeline', JobController.getTimeline);

    // 4. POST /jpcb/move-job or /jpcb/move
    Router.post('jpcb/move-job', JobController.moveJob);
    Router.post('jpcb/move', JobController.moveJob);

    // 5. POST /jpcb/start-process
    Router.post('jpcb/start-process', JobController.startProcess);

    // 6. POST /jpcb/finish-process
    Router.post('jpcb/finish-process', JobController.finishProcess);

    // 7. POST /jpcb/stop-process
    Router.post('jpcb/stop-process', JobController.stopProcess);

    // 8. POST /jpcb/resume-process
    Router.post('jpcb/resume-process', JobController.resumeProcess);

    // 9. POST /jpcb/waiting-part
    Router.post('jpcb/waiting-part', JobController.requestWaitingPart);

    // 10. POST /jpcb/qc-submit or /jpcb/qc
    Router.post('jpcb/qc-submit', JobController.submitQC);
    Router.post('jpcb/qc', JobController.submitQC);

    // 11. GET/POST /jpcb/delivery-ready
    Router.get('jpcb/delivery-ready', JobController.checkDeliveryReadiness);
    Router.post('jpcb/delivery-ready', JobController.checkDeliveryReadiness);

    Logger.info('[JPCBRouter] Successfully registered JPCB routes to JobController');
  }

  // Auto-initialize routes on script load
  init();

  return {
    init: init
  };
})();
