/**
 * Body & Paint Management System (BPMS) - Upload Router
 * 
 * Registers API endpoints for Google Drive uploads (Before Repair, Progress, After Repair, Documents),
 * thumbnail generation, file deletions, content replacements, and metadata updates.
 * Delegates execution to UploadController.
 * 
 * @module UploadRouter
 */

const UploadRouter = (function () {
  'use strict';

  function init() {
    // 1. Upload Photo Before Repair: POST upload/photo/before or action=upload/photo/before
    Router.post('upload/photo/before', UploadController.uploadBeforeRepairPhoto);

    // 2. Upload Stage Progress Photo: POST upload/photo/progress or action=upload/photo/progress
    Router.post('upload/photo/progress', UploadController.uploadProgressPhoto);

    // 3. Upload Photo After Repair: POST upload/photo/after or action=upload/photo/after
    Router.post('upload/photo/after', UploadController.uploadAfterRepairPhoto);

    // 4. List Photos for a Job: GET upload/photo/list or action=upload/photo/list
    Router.get('upload/photo/list', UploadController.listPhotos);

    // 5. Delete Photo: POST upload/photo/delete or action=upload/photo/delete
    Router.post('upload/photo/delete', UploadController.deletePhoto);

    // 6. Replace Photo File Content: POST upload/photo/replace or action=upload/photo/replace
    Router.post('upload/photo/replace', UploadController.replacePhoto);

    // 7. Update Photo Metadata: POST upload/photo/metadata or action=upload/photo/metadata
    Router.post('upload/photo/metadata', UploadController.updatePhotoMetadata);

    // 8. Upload Document: POST upload/document or action=upload/document
    Router.post('upload/document', UploadController.uploadDocument);

    // 9. List Documents for a Job: GET upload/document/list or action=upload/document/list
    Router.get('upload/document/list', UploadController.listDocuments);

    // 10. Delete Document: POST upload/document/delete or action=upload/document/delete
    Router.post('upload/document/delete', UploadController.deleteDocument);

    // 11. Replace Document File Content: POST upload/document/replace or action=upload/document/replace
    Router.post('upload/document/replace', UploadController.replaceDocument);

    // 12. Update Document Metadata: POST upload/document/metadata or action=upload/document/metadata
    Router.post('upload/document/metadata', UploadController.updateDocumentMetadata);

    // 13. Get File Thumbnail Links: GET upload/thumbnail or action=upload/thumbnail
    Router.get('upload/thumbnail', UploadController.getThumbnail);

    Logger.info('[UploadRouter] Successfully registered Upload routes to UploadController');
  }

  // Auto-initialize routes on script load
  init();

  return {
    init: init
  };
})();
