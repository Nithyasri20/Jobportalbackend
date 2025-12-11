// server/routes/jobRoutes.js
const express = require('express');
const router = express.Router();
const {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
  applyForJob,
  getMyApplications,
  getRecommendedJobs
} = require('../controllers/jobsController');
const { authMiddleware: protect, roleCheck: authorize } = require('../middleware/authMiddleware');

// Public routes
router.get('/', getJobs);
router.get('/:id', getJobById);

// Protected routes
router.use(protect);

// Jobseeker routes
router.get('/my-applications', authorize('jobseeker'), getMyApplications);
router.get('/recommended', authorize('jobseeker'), getRecommendedJobs);
router.post('/:id/apply', authorize('jobseeker'), applyForJob);

// Recruiter routes
router.post('/', authorize('recruiter'), createJob);
router.put('/:id', authorize('recruiter'), updateJob);
router.delete('/:id', authorize('recruiter'), deleteJob);

module.exports = router;