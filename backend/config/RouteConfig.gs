/**
 * Body & Paint Management System (BPMS) - Route Configuration
 * 
 * Central registry configuration declaring metadata-driven routes for API v1 and legacy paths.
 * Configures HTTP methods, endpoint paths, controller bindings, auth requirements, RBAC permissions,
 * request validators, rate limits, audit flags, and documentation metadata.
 * 
 * @module RouteConfig
 */

const RouteConfig = (function () {
  'use strict';

  /**
   * System API Route Definitions List.
   * Every route entry defines full metadata for centralized RouteRegistry registration.
   */
  const ROUTE_DEFINITIONS = [
    // ==========================================
    // 1. SYSTEM & HEALTH DIAGNOSTICS
    // ==========================================
    {
      method: 'GET',
      path: '/api/v1/system/health',
      controller: 'HealthController',
      action: 'getHealth',
      requiresAuth: false,
      permissions: [],
      validator: null,
      description: 'Check system health and database connectivity status',
      version: 'v1',
      tags: ['system', 'health'],
      rateLimit: 120,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/system/ping',
      controller: 'HealthController',
      action: 'ping',
      requiresAuth: false,
      permissions: [],
      validator: null,
      description: 'Simple ping endpoint for keep-alive diagnostics',
      version: 'v1',
      tags: ['system', 'ping'],
      rateLimit: 120,
      audit: false
    },
    {
      method: 'POST',
      path: '/api/v1/system/ping',
      controller: 'HealthController',
      action: 'ping',
      requiresAuth: false,
      permissions: [],
      validator: null,
      description: 'POST ping endpoint for WebApp keep-alive check',
      version: 'v1',
      tags: ['system', 'ping'],
      rateLimit: 120,
      audit: false
    },

    // ==========================================
    // 2. AUTHENTICATION & AUTHORIZATION
    // ==========================================
    {
      method: 'POST',
      path: '/api/v1/auth/login',
      controller: 'AuthController',
      action: 'login',
      requiresAuth: false,
      permissions: [],
      validator: 'AuthValidator.login',
      description: 'Authenticate user credentials and issue JWT bearer token',
      version: 'v1',
      tags: ['auth', 'login'],
      rateLimit: 20,
      audit: true
    },
    {
      method: 'GET',
      path: '/api/v1/auth/verify',
      controller: 'AuthController',
      action: 'verify',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Verify current JWT session token validity',
      version: 'v1',
      tags: ['auth', 'verify'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'POST',
      path: '/api/v1/auth/verify',
      controller: 'AuthController',
      action: 'verify',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'POST session token verification',
      version: 'v1',
      tags: ['auth', 'verify'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'POST',
      path: '/api/v1/auth/logout',
      controller: 'AuthController',
      action: 'logout',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Invalidate active user session token',
      version: 'v1',
      tags: ['auth', 'logout'],
      rateLimit: 30,
      audit: true
    },

    // ==========================================
    // 3. MASTER DATA MANAGEMENT
    // ==========================================
    {
      method: 'GET',
      path: '/api/v1/master/data',
      controller: 'MasterController',
      action: 'getAllMasterData',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Fetch complete consolidated master data records',
      version: 'v1',
      tags: ['master', 'all'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/master/stages',
      controller: 'MasterController',
      action: 'getStages',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Retrieve workflow production stages dataset',
      version: 'v1',
      tags: ['master', 'stages'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/master/vendors',
      controller: 'MasterController',
      action: 'getVendors',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Retrieve registered vendor and sublet partner directory',
      version: 'v1',
      tags: ['master', 'vendors'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/master/users',
      controller: 'MasterController',
      action: 'getUsers',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Retrieve system user management directory',
      version: 'v1',
      tags: ['master', 'users'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/master/query',
      controller: 'MasterController',
      action: 'querySheet',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Execute filtered query against master spreadsheet tables',
      version: 'v1',
      tags: ['master', 'query'],
      rateLimit: 30,
      audit: false
    },

    // ==========================================
    // 4. DIGITAL JPCB & JOB WORKFLOW
    // ==========================================
    {
      method: 'GET',
      path: '/api/v1/jobs/board',
      controller: 'JobController',
      action: 'getBoard',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Fetch Digital JPCB Kanban Board production state',
      version: 'v1',
      tags: ['jpcb', 'board'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/jobs/queue',
      controller: 'JobController',
      action: 'getQueue',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Fetch waiting and queued job records by stage',
      version: 'v1',
      tags: ['jpcb', 'queue'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/jobs/timeline',
      controller: 'JobController',
      action: 'getTimeline',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Retrieve job stage transition timeline logs',
      version: 'v1',
      tags: ['jpcb', 'timeline'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'POST',
      path: '/api/v1/jobs/move',
      controller: 'JobController',
      action: 'moveJob',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'FOREMAN', 'MANAGER'],
      validator: 'JobValidator.moveJob',
      description: 'Move job across JPCB production stages',
      version: 'v1',
      tags: ['jpcb', 'move'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/jobs/start-process',
      controller: 'JobController',
      action: 'startProcess',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'FOREMAN', 'VENDOR'],
      validator: 'JobValidator.startProcess',
      description: 'Start active work process for a job stage',
      version: 'v1',
      tags: ['jpcb', 'start'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/jobs/finish-process',
      controller: 'JobController',
      action: 'finishProcess',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'FOREMAN', 'QC', 'VENDOR'],
      validator: 'JobValidator.finishProcess',
      description: 'Complete active work process for a job stage',
      version: 'v1',
      tags: ['jpcb', 'finish'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/jobs/stop-process',
      controller: 'JobController',
      action: 'stopProcess',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'FOREMAN', 'MANAGER'],
      validator: 'JobValidator.stopProcess',
      description: 'Pause or stop active process for a job stage',
      version: 'v1',
      tags: ['jpcb', 'stop'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/jobs/resume-process',
      controller: 'JobController',
      action: 'resumeProcess',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'FOREMAN'],
      validator: 'JobValidator.resumeProcess',
      description: 'Resume paused work process for a job stage',
      version: 'v1',
      tags: ['jpcb', 'resume'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/jobs/waiting-part',
      controller: 'JobController',
      action: 'requestWaitingPart',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'FOREMAN'],
      validator: 'JobValidator.waitingPart',
      description: 'Register waiting part hold status for a job',
      version: 'v1',
      tags: ['jpcb', 'waiting-part'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/jobs/qc-submit',
      controller: 'JobController',
      action: 'submitQC',
      requiresAuth: true,
      permissions: ['ADMIN', 'QC', 'FOREMAN', 'MANAGER'],
      validator: 'JobValidator.submitQC',
      description: 'Submit Quality Control inspection assessment',
      version: 'v1',
      tags: ['jpcb', 'qc'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'GET',
      path: '/api/v1/jobs/delivery-ready',
      controller: 'JobController',
      action: 'checkDeliveryReadiness',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Verify job delivery readiness checklist status',
      version: 'v1',
      tags: ['jpcb', 'delivery'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'POST',
      path: '/api/v1/jobs/delivery-ready',
      controller: 'JobController',
      action: 'checkDeliveryReadiness',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'MANAGER'],
      validator: null,
      description: 'Confirm delivery readiness for a finished vehicle',
      version: 'v1',
      tags: ['jpcb', 'delivery'],
      rateLimit: 30,
      audit: true
    },

    // ==========================================
    // 5. EXECUTIVE DASHBOARD & ANALYTICS
    // ==========================================
    {
      method: 'GET',
      path: '/api/v1/dashboard/summary',
      controller: 'DashboardController',
      action: 'getExecutiveSummary',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Fetch executive dashboard summary metrics and counters',
      version: 'v1',
      tags: ['dashboard', 'summary'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/dashboard/kpi',
      controller: 'DashboardController',
      action: 'getKpiMetrics',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Fetch Key Performance Indicators (SLA, Lead Time, Pass Rate)',
      version: 'v1',
      tags: ['dashboard', 'kpi'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/dashboard/stage-distribution',
      controller: 'DashboardController',
      action: 'getStageDistribution',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Retrieve vehicle counts grouped by production stage',
      version: 'v1',
      tags: ['dashboard', 'stages'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/dashboard/bottlenecks',
      controller: 'DashboardController',
      action: 'getBottlenecks',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Detect current workshop stage bottleneck constraints',
      version: 'v1',
      tags: ['dashboard', 'bottlenecks'],
      rateLimit: 60,
      audit: false
    },

    // ==========================================
    // 6. NOTIFICATIONS & REMINDERS
    // ==========================================
    {
      method: 'POST',
      path: '/api/v1/notification/send',
      controller: 'NotificationController',
      action: 'sendNotification',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'MANAGER'],
      validator: null,
      description: 'Send custom user alert email or push notification',
      version: 'v1',
      tags: ['notification', 'send'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/notification/sla-warning',
      controller: 'NotificationController',
      action: 'sendSlaWarning',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'MANAGER'],
      validator: null,
      description: 'Trigger SLA warning notification for delayed jobs',
      version: 'v1',
      tags: ['notification', 'sla'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/notification/waiting-part',
      controller: 'NotificationController',
      action: 'sendWaitingPartReminder',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'MANAGER'],
      validator: null,
      description: 'Send parts department waiting part status alert',
      version: 'v1',
      tags: ['notification', 'parts'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/notification/qc-ready',
      controller: 'NotificationController',
      action: 'sendQcReady',
      requiresAuth: true,
      permissions: ['ADMIN', 'FOREMAN', 'MANAGER'],
      validator: null,
      description: 'Notify Quality Inspectors that vehicle is ready for QC',
      version: 'v1',
      tags: ['notification', 'qc'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/notification/delivery-ready',
      controller: 'NotificationController',
      action: 'sendDeliveryReady',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'MANAGER'],
      validator: null,
      description: 'Notify Service Advisor that vehicle is ready for customer delivery',
      version: 'v1',
      tags: ['notification', 'delivery'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'GET',
      path: '/api/v1/notification/list',
      controller: 'NotificationController',
      action: 'getNotifications',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Retrieve user notification alert history',
      version: 'v1',
      tags: ['notification', 'list'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'POST',
      path: '/api/v1/notification/run-reminders',
      controller: 'NotificationController',
      action: 'runReminders',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Trigger automated SLA and waiting part reminder sweep',
      version: 'v1',
      tags: ['notification', 'reminders'],
      rateLimit: 10,
      audit: true
    },

    // ==========================================
    // 7. REPORTS & EXPORTS
    // ==========================================
    {
      method: 'GET',
      path: '/api/v1/report/production',
      controller: 'ReportController',
      action: 'getProductionReport',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER', 'SERVICE_ADVISOR'],
      validator: null,
      description: 'Generate workshop production report dataset',
      version: 'v1',
      tags: ['report', 'production'],
      rateLimit: 30,
      audit: false
    },
    {
      method: 'POST',
      path: '/api/v1/report/production',
      controller: 'ReportController',
      action: 'getProductionReport',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER', 'SERVICE_ADVISOR'],
      validator: null,
      description: 'Generate filtered workshop production report dataset',
      version: 'v1',
      tags: ['report', 'production'],
      rateLimit: 30,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/report/vendor',
      controller: 'ReportController',
      action: 'getVendorReport',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Generate sublet vendor performance report',
      version: 'v1',
      tags: ['report', 'vendor'],
      rateLimit: 30,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/report/qc',
      controller: 'ReportController',
      action: 'getQcReport',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER', 'QC'],
      validator: null,
      description: 'Generate Quality Control defect analytics report',
      version: 'v1',
      tags: ['report', 'qc'],
      rateLimit: 30,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/report/daily',
      controller: 'ReportController',
      action: 'getDailyReport',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Generate daily operational workshop report',
      version: 'v1',
      tags: ['report', 'daily'],
      rateLimit: 30,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/report/monthly',
      controller: 'ReportController',
      action: 'getMonthlyReport',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Generate monthly executive operational report',
      version: 'v1',
      tags: ['report', 'monthly'],
      rateLimit: 30,
      audit: false
    },
    {
      method: 'GET',
      path: '/api/v1/report/summary',
      controller: 'ReportController',
      action: 'getSummaryReport',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Generate executive summary performance report',
      version: 'v1',
      tags: ['report', 'summary'],
      rateLimit: 30,
      audit: false
    },
    {
      method: 'POST',
      path: '/api/v1/report/export',
      controller: 'ReportController',
      action: 'exportReport',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER', 'SERVICE_ADVISOR'],
      validator: null,
      description: 'Export report data in specified file format (PDF, Excel, CSV)',
      version: 'v1',
      tags: ['report', 'export'],
      rateLimit: 15,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/report/export/pdf',
      controller: 'ReportController',
      action: 'exportPdf',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Export report directly to PDF file document',
      version: 'v1',
      tags: ['report', 'pdf'],
      rateLimit: 15,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/report/export/excel',
      controller: 'ReportController',
      action: 'exportExcel',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Export report directly to Excel spreadsheet',
      version: 'v1',
      tags: ['report', 'excel'],
      rateLimit: 15,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/report/export/csv',
      controller: 'ReportController',
      action: 'exportCsv',
      requiresAuth: true,
      permissions: ['ADMIN', 'MANAGER'],
      validator: null,
      description: 'Export report directly to raw CSV file format',
      version: 'v1',
      tags: ['report', 'csv'],
      rateLimit: 20,
      audit: true
    },

    // ==========================================
    // 8. FILE & MEDIA UPLOADS
    // ==========================================
    {
      method: 'POST',
      path: '/api/v1/upload/photo/before',
      controller: 'UploadController',
      action: 'uploadBeforeRepairPhoto',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'FOREMAN'],
      validator: null,
      description: 'Upload vehicle photo before repair process',
      version: 'v1',
      tags: ['upload', 'photo'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/upload/photo/progress',
      controller: 'UploadController',
      action: 'uploadProgressPhoto',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'FOREMAN', 'VENDOR'],
      validator: null,
      description: 'Upload vehicle stage progress photo',
      version: 'v1',
      tags: ['upload', 'photo'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'POST',
      path: '/api/v1/upload/photo/after',
      controller: 'UploadController',
      action: 'uploadAfterRepairPhoto',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'FOREMAN', 'QC'],
      validator: null,
      description: 'Upload vehicle photo after repair process completion',
      version: 'v1',
      tags: ['upload', 'photo'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'GET',
      path: '/api/v1/upload/photo/list',
      controller: 'UploadController',
      action: 'listPhotos',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'List Google Drive photo attachments for a job',
      version: 'v1',
      tags: ['upload', 'photo'],
      rateLimit: 60,
      audit: false
    },
    {
      method: 'POST',
      path: '/api/v1/upload/document',
      controller: 'UploadController',
      action: 'uploadDocument',
      requiresAuth: true,
      permissions: ['ADMIN', 'SERVICE_ADVISOR', 'MANAGER'],
      validator: null,
      description: 'Upload job related document (Insurance, Work Order)',
      version: 'v1',
      tags: ['upload', 'document'],
      rateLimit: 30,
      audit: true
    },
    {
      method: 'GET',
      path: '/api/v1/upload/thumbnail',
      controller: 'UploadController',
      action: 'getThumbnail',
      requiresAuth: true,
      permissions: [],
      validator: null,
      description: 'Fetch cached thumbnail URL for Google Drive media file',
      version: 'v1',
      tags: ['upload', 'thumbnail'],
      rateLimit: 120,
      audit: false
    }
  ];

  /**
   * Unversioned Legacy Path Mappings for 100% Backward Compatibility.
   * Maps legacy query actions (e.g. action=jpcb/board) directly to RouteRegistry.
   */
  const LEGACY_PATH_ALIASES = [
    { legacyPath: '/health', targetPath: '/api/v1/system/health', method: 'GET' },
    { legacyPath: '/ping', targetPath: '/api/v1/system/ping', method: 'GET' },
    { legacyPath: '/ping', targetPath: '/api/v1/system/ping', method: 'POST' },
    { legacyPath: '/auth/login', targetPath: '/api/v1/auth/login', method: 'POST' },
    { legacyPath: '/auth/verify', targetPath: '/api/v1/auth/verify', method: 'GET' },
    { legacyPath: '/auth/verify', targetPath: '/api/v1/auth/verify', method: 'POST' },
    { legacyPath: '/auth/logout', targetPath: '/api/v1/auth/logout', method: 'POST' },
    { legacyPath: '/master/data', targetPath: '/api/v1/master/data', method: 'GET' },
    { legacyPath: '/master/all', targetPath: '/api/v1/master/data', method: 'GET' },
    { legacyPath: '/master/stages', targetPath: '/api/v1/master/stages', method: 'GET' },
    { legacyPath: '/master/vendors', targetPath: '/api/v1/master/vendors', method: 'GET' },
    { legacyPath: '/master/users', targetPath: '/api/v1/master/users', method: 'GET' },
    { legacyPath: '/query', targetPath: '/api/v1/master/query', method: 'GET' },
    { legacyPath: '/jpcb/board', targetPath: '/api/v1/jobs/board', method: 'GET' },
    { legacyPath: '/jpcb/queue', targetPath: '/api/v1/jobs/queue', method: 'GET' },
    { legacyPath: '/jpcb/timeline', targetPath: '/api/v1/jobs/timeline', method: 'GET' },
    { legacyPath: '/jpcb/move-job', targetPath: '/api/v1/jobs/move', method: 'POST' },
    { legacyPath: '/jpcb/move', targetPath: '/api/v1/jobs/move', method: 'POST' },
    { legacyPath: '/jpcb/start-process', targetPath: '/api/v1/jobs/start-process', method: 'POST' },
    { legacyPath: '/jpcb/finish-process', targetPath: '/api/v1/jobs/finish-process', method: 'POST' },
    { legacyPath: '/jpcb/stop-process', targetPath: '/api/v1/jobs/stop-process', method: 'POST' },
    { legacyPath: '/jpcb/resume-process', targetPath: '/api/v1/jobs/resume-process', method: 'POST' },
    { legacyPath: '/jpcb/waiting-part', targetPath: '/api/v1/jobs/waiting-part', method: 'POST' },
    { legacyPath: '/jpcb/qc-submit', targetPath: '/api/v1/jobs/qc-submit', method: 'POST' },
    { legacyPath: '/jpcb/qc', targetPath: '/api/v1/jobs/qc-submit', method: 'POST' },
    { legacyPath: '/jpcb/delivery-ready', targetPath: '/api/v1/jobs/delivery-ready', method: 'GET' },
    { legacyPath: '/jpcb/delivery-ready', targetPath: '/api/v1/jobs/delivery-ready', method: 'POST' },
    { legacyPath: '/dashboard/summary', targetPath: '/api/v1/dashboard/summary', method: 'GET' },
    { legacyPath: '/dashboard/kpi', targetPath: '/api/v1/dashboard/kpi', method: 'GET' },
    { legacyPath: '/dashboard/stage-distribution', targetPath: '/api/v1/dashboard/stage-distribution', method: 'GET' },
    { legacyPath: '/dashboard/bottlenecks', targetPath: '/api/v1/dashboard/bottlenecks', method: 'GET' },
    { legacyPath: '/notification/send', targetPath: '/api/v1/notification/send', method: 'POST' },
    { legacyPath: '/notification/sla-warning', targetPath: '/api/v1/notification/sla-warning', method: 'POST' },
    { legacyPath: '/notification/waiting-part', targetPath: '/api/v1/notification/waiting-part', method: 'POST' },
    { legacyPath: '/notification/qc-ready', targetPath: '/api/v1/notification/qc-ready', method: 'POST' },
    { legacyPath: '/notification/delivery-ready', targetPath: '/api/v1/notification/delivery-ready', method: 'POST' },
    { legacyPath: '/notification/list', targetPath: '/api/v1/notification/list', method: 'GET' },
    { legacyPath: '/notification/run-reminders', targetPath: '/api/v1/notification/run-reminders', method: 'POST' },
    { legacyPath: '/report/production', targetPath: '/api/v1/report/production', method: 'GET' },
    { legacyPath: '/report/production', targetPath: '/api/v1/report/production', method: 'POST' },
    { legacyPath: '/report/vendor', targetPath: '/api/v1/report/vendor', method: 'GET' },
    { legacyPath: '/report/qc', targetPath: '/api/v1/report/qc', method: 'GET' },
    { legacyPath: '/report/daily', targetPath: '/api/v1/report/daily', method: 'GET' },
    { legacyPath: '/report/monthly', targetPath: '/api/v1/report/monthly', method: 'GET' },
    { legacyPath: '/report/summary', targetPath: '/api/v1/report/summary', method: 'GET' },
    { legacyPath: '/report/export', targetPath: '/api/v1/report/export', method: 'POST' },
    { legacyPath: '/report/export/pdf', targetPath: '/api/v1/report/export/pdf', method: 'POST' },
    { legacyPath: '/report/export/excel', targetPath: '/api/v1/report/export/excel', method: 'POST' },
    { legacyPath: '/report/export/csv', targetPath: '/api/v1/report/export/csv', method: 'POST' },
    { legacyPath: '/upload/photo/before', targetPath: '/api/v1/upload/photo/before', method: 'POST' },
    { legacyPath: '/upload/photo/progress', targetPath: '/api/v1/upload/photo/progress', method: 'POST' },
    { legacyPath: '/upload/photo/after', targetPath: '/api/v1/upload/photo/after', method: 'POST' },
    { legacyPath: '/upload/photo/list', targetPath: '/api/v1/upload/photo/list', method: 'GET' },
    { legacyPath: '/upload/document', targetPath: '/api/v1/upload/document', method: 'POST' },
    { legacyPath: '/upload/thumbnail', targetPath: '/api/v1/upload/thumbnail', method: 'GET' }
  ];

  let initialized = false;

  /**
   * Registers all system routes and backward-compatible legacy aliases into RouteRegistry.
   */
  function init() {
    if (initialized) return;

    if (typeof RouteRegistry === 'undefined' || !RouteRegistry.register) {
      if (typeof Logger !== 'undefined' && Logger.warn) {
        Logger.warn('[RouteConfig] RouteRegistry unavailable during init');
      }
      return;
    }

    // 1. Register canonical API route definitions
    ROUTE_DEFINITIONS.forEach(def => {
      RouteRegistry.register(def);
    });

    // 2. Register legacy backward-compatibility path aliases
    LEGACY_PATH_ALIASES.forEach(alias => {
      const canonicalDef = ROUTE_DEFINITIONS.find(
        r => r.path === alias.targetPath && r.method === alias.method
      );
      if (canonicalDef) {
        const legacyDef = Object.assign({}, canonicalDef, {
          path: alias.legacyPath,
          description: `[Legacy Alias] ${canonicalDef.description}`
        });
        RouteRegistry.register(legacyDef);
      }
    });

    initialized = true;

    if (typeof Logger !== 'undefined' && Logger.info) {
      Logger.info(`[RouteConfig] Successfully initialized ${ROUTE_DEFINITIONS.length} canonical routes and ${LEGACY_PATH_ALIASES.length} legacy aliases in RouteRegistry`);
    }
  }

  return {
    init: init,
    ROUTE_DEFINITIONS: ROUTE_DEFINITIONS,
    LEGACY_PATH_ALIASES: LEGACY_PATH_ALIASES
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = RouteConfig;
}
