const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const { protect, authorize } = require('../middleware/auth');
const {
  getProfile,
  updateProfile,
  getMatchingJobs,
  getMyApplications
} = require('../controllers/jobseekerController');

// Debug middleware
router.use((req, res, next) => {
  console.log(`Jobseeker Route Hit: ${req.method} ${req.originalUrl}`);
  next();
});

// Apply auth middleware to all routes
router.use(protect);
router.use(authorize('jobseeker'));

// @route   GET /api/jobseeker/profile
// @desc    Get jobseeker profile
// @access  Private/Jobseeker
router.get('/profile', (req, res, next) => {
  console.log('GET /profile route hit');
  return getProfile(req, res, next);
});

// Also handle /profile/ for consistency
router.get('/profile/', (req, res, next) => {
  console.log('GET /profile/ route hit');
  return getProfile(req, res, next);
});

// @route   PUT /api/jobseeker/profile
// @desc    Update jobseeker profile
// @access  Private/Jobseeker
const updateProfileValidations = [
  check('name', 'Name is required').not().isEmpty(),
  check('email', 'Please include a valid email').isEmail(),
  check('skills').optional().isArray().withMessage('Skills must be an array')
];

// Handle both /profile and /profile/
const handleProfileUpdate = (req, res, next) => {
  console.log('PUT /profile route hit');
  console.log('Request body:', req.body);
  return updateProfile(req, res, next);
};

router.put('/profile', updateProfileValidations, handleProfileUpdate);
router.put('/profile/', updateProfileValidations, handleProfileUpdate);

// @route   GET /api/jobseeker/jobs
// @desc    Get jobs matching jobseeker's skills
// @access  Private/Jobseeker
router.get('/jobs', (req, res, next) => {
  console.log('GET /jobs route hit');
  getMatchingJobs(req, res, next);
});

// @route   GET /api/jobseeker/applications
// @desc    Get jobseeker's applications
// @access  Private/Jobseeker
router.get('/applications', (req, res, next) => {
  console.log('GET /applications route hit');
  getMyApplications(req, res, next);
});

// Handle unhandled routes
router.use((req, res, next) => {
  console.log(`Unhandled route: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
    method: req.method
  });
});

module.exports = router;
