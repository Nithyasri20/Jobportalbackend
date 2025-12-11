const express = require("express");
const router = express.Router();
const Job = require("../models/Job");
const Application = require("../models/Application");
const User = require("../models/User");
const { authMiddleware, roleCheck } = require("../middleware/authMiddleware");
const multer = require("multer");
const path = require("path");

// Resume upload setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/resumes/");
  },
  filename: (req, file, cb) => {
    cb(null, `${req.user.id}_${Date.now()}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage });

// @desc    Get application status
// @route   GET /api/applications/:id
// @access  Private
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    console.log('Fetching application status for ID:', req.params.id);
    console.log('Current user ID:', req.user.id);

    const application = await Application.findOne({
      _id: req.params.id,
      $or: [
        { user: req.user.id }, // Jobseeker can view their own application
        { 'job.recruiter': req.user.id } // Recruiter can view applications for their jobs
      ]
    })
    .populate({
      path: 'job',
      select: 'title company recruiter',
      populate: {
        path: 'recruiter',
        select: 'name email'
      }
    })
    .populate('user', 'name email');

    if (!application) {
      console.log('Application not found or access denied');
      return res.status(404).json({ 
        success: false,
        message: 'Application not found or access denied' 
      });
    }

    console.log('Application found:', application);

    // Format the response
    const response = {
      success: true,
      data: {
        _id: application._id,
        job: {
          _id: application.job?._id,
          title: application.job?.title,
          company: application.job?.company,
          recruiter: application.job?.recruiter
        },
        user: {
          _id: application.user?._id,
          name: application.user?.name,
          email: application.user?.email
        },
        currentStatus: application.status,
        statusHistory: application.statusHistory || [],
        appliedAt: application.createdAt,
        resume: application.resume,
        coverLetter: application.coverLetter
      }
    };

    console.log('Sending response:', response);
    res.json(response);

  } catch (error) {
    console.error('Get application status error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server Error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Apply to a job
router.post(
  "/apply/:jobId",
  authMiddleware,
  roleCheck(["jobseeker"]),
  upload.single("resume"),
  async (req, res) => {
    try {
      const job = await Job.findById(req.params.jobId);
      if (!job) return res.status(404).json({ message: "Job not found" });

      // Check if user already applied
      const existingApplication = await Application.findOne({
        job: job._id,
        user: req.user.id
      });

      if (existingApplication) {
        return res.status(400).json({ message: "Already applied to this job" });
      }

      // Create new application
      const application = new Application({
        job: job._id,
        user: req.user.id,
        resume: req.file ? `/uploads/resumes/${req.file.filename}` : null,
        coverLetter: req.body.coverLetter || '',
        status: 'applied'
      });

      await application.save();

      // Add to job's applicants array
      job.applicants.push({
        user: req.user.id,
        application: application._id
      });
      await job.save();

      res.status(201).json({ 
        success: true,
        message: "Applied successfully!",
        data: application
      });
    } catch (err) {
      console.error('Apply to job error:', err);
      res.status(500).json({ 
        success: false,
        message: "Server Error",
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
      });
    }
  }
);

module.exports = router;