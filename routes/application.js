const express = require("express");
const router = express.Router();
const Job = require("../models/Job");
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

// Apply to a job
router.post(
  "/apply/:jobId",
  authMiddleware,
  roleCheck(["jobseeker"]),
  upload.single("resume"), // optional resume upload
  async (req, res) => {
    try {
      const job = await Job.findById(req.params.jobId);
      if (!job) {
        return res.status(404).json({ 
          success: false,
          message: "Job not found" 
        });
      }

      // Check if user already applied
      const alreadyApplied = job.applicants.some(
        applicant => applicant.user && applicant.user.toString() === req.user.id
      );

      if (alreadyApplied) {
        return res.status(400).json({ 
          success: false,
          message: "You have already applied to this job" 
        });
      }

      // Create new application object
      const newApplication = {
        user: req.user.id,
        resume: req.file ? req.file.filename : null,
        status: 'applied',
        appliedAt: new Date()
      };

      // Add to job's applicants array
      job.applicants.push(newApplication);
      job.markModified('applicants');
      
      await job.save();
      
      res.status(201).json({
        success: true,
        message: 'Application submitted successfully',
        data: newApplication
      });
    } catch (err) {
      console.error('Error applying to job:', {
        error: err.message,
        stack: err.stack,
        jobId: req.params.jobId,
        userId: req.user?.id
      });
      res.status(500).json({ 
        success: false,
        message: 'Error submitting application',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
      });
    }
  }
);

// Get all applications of a job (Recruiter only)
router.get(
  "/job/:jobId/applicants",
  authMiddleware,
  roleCheck(["recruiter"]),
  async (req, res) => {
    try {
      const job = await Job.findById(req.params.jobId).populate("applicants", "name email skills experience resume");
      if (!job) return res.status(404).json({ message: "Job not found" });

      // Only the recruiter who posted the job can view applicants
      if (job.recruiter.toString() !== req.user.id) {
        return res.status(403).json({ message: "Permission denied" });
      }

      res.json(job.applicants);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

module.exports = router;
