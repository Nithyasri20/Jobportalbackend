const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  postJob,
  getPostedJobs,
  getJob,
  getJobApplications,
  updateApplicationStatus,
  deleteJob,
  updateJob
} = require('../controllers/recruiterController');

// Protect all routes with authentication
router.use(protect);

// Authorize only recruiters
router.use(authorize('recruiter'));

// Job routes
router.route('/jobs')
  .post(postJob)
  .get(getPostedJobs);

// Job CRUD routes
router.route('/jobs/:jobId')
  .get(getJob)         // GET /api/recruiter/jobs/:jobId
  .put(updateJob)      // PUT /api/recruiter/jobs/:jobId
  .delete(deleteJob);  // DELETE /api/recruiter/jobs/:jobId

router.route('/jobs/:jobId/applications')
  .get(getJobApplications);

router.route('/applications/:applicationId')
  .put(updateApplicationStatus);

module.exports = router;
