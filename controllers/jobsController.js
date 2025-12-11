// server/controllers/jobsController.js
const Job = require('../models/Job');
const User = require('../models/User');
const Application = require('../models/ApplicationModel');

// @desc    Get all applications for current jobseeker
// @route   GET /api/jobs/my-applications
// @access  Private/Jobseeker
// @desc    Get all applications for current jobseeker
// @route   GET /api/jobs/my-applications
// @access  Private/Jobseeker
// @desc    Get all applications for current jobseeker
// @route   GET /api/jobs/my-applications
// @access  Private/Jobseeker
// @desc    Get recommended jobs for jobseeker
// @route   GET /api/jobs/recommended
// @access  Private/Jobseeker
const getRecommendedJobs = async (req, res) => {
  try {
    // Get all active jobs with just the title and company name
    const jobs = await Job.find({ status: 'active' })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('title company salary location jobType')
      .lean();
    
    res.json({ 
      success: true, 
      data: jobs,
      message: 'Recommended jobs fetched successfully' 
    });
  } catch (error) {
    console.error('Error in getRecommendedJobs:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching recommended jobs',
      error: error.message 
    });
  }
};

const getMyApplications = async (req, res) => {
  try {
    console.log('=== Starting getMyApplications ===');
    console.log('Request user object:', req.user); // Debug: Check the entire user object
    
    if (!req.user) {
      return res.status(401).json({ 
        success: false,
        message: 'User not authenticated' 
      });
    }

    if (!req.user.id) {
      return res.status(400).json({ 
        success: false,
        message: 'User ID not found in token',
        user: req.user // Debug: See what's actually in the user object
      });
    }

    console.log('User ID from token:', req.user.id);

    // Find all applications for the current user
    const applications = await Application.find({ 
      user: req.user.id 
    })
    .populate({
      path: 'job',
      select: 'title description location salary jobType',
      populate: {
        path: 'recruiter',
        select: 'name email company'
      }
    })
    .sort('-appliedAt');

    console.log(`Found ${applications.length} applications`);

    // Format the response
    const formattedApplications = applications.map(app => ({
      _id: app._id,
      job: {
        _id: app.job?._id,
        title: app.job?.title,
        company: app.job?.recruiter?.company || 'No company',
        location: app.job?.location,
        salary: app.job?.salary,
        jobType: app.job?.jobType
      },
      status: app.status,
      appliedAt: app.appliedAt,
      resume: app.resume,
      coverLetter: app.coverLetter || ''
    }));

    res.json({
      success: true,
      count: formattedApplications.length,
      data: formattedApplications
    });
    
  } catch (error) {
    console.error('=== ERROR in getMyApplications ===');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
// @desc    Apply for a job
// @route   POST /api/jobs/:id/apply
// @access  Private/Jobseeker
const applyForJob = async (req, res) => {
  try {
    console.log('Apply for job request:', { 
      jobId: req.params.id, 
      userId: req.user.id, 
      body: req.body 
    });
    
    const job = await Job.findById(req.params.id);
    if (!job) {
      console.log('Job not found:', req.params.id);
      return res.status(404).json({ 
        success: false,
        message: 'Job not found' 
      });
    }

    // Check if already applied
    const alreadyApplied = job.applicants.some(
      applicant => applicant.user && applicant.user.toString() === req.user.id
    );

    if (alreadyApplied) {
      console.log('User already applied to this job');
      return res.status(400).json({ 
        success: false,
        message: 'You have already applied for this job' 
      });
    }

    if (!req.body.resume) {
      console.log('Resume is required');
      return res.status(400).json({
        success: false,
        message: 'Resume is required'
      });
    }

    // Create new application object that matches the applicantSchema
    const newApplication = {
      user: req.user.id,  // This is the user ID from the authenticated user
      resume: req.body.resume,
      status: 'applied',
      appliedAt: new Date()
    };

    // Add to job's applicants array
    job.applicants.push(newApplication);
    
    // Mark the applicants array as modified
    job.markModified('applicants');
    
    await job.save();
    console.log('Job application submitted successfully');

    // Populate the user details in the response
    const populatedJob = await Job.findById(job._id)
      .populate('applicants.user', 'name email');

    const savedApplication = populatedJob.applicants.find(
      app => app.user._id.toString() === req.user.id
    );

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: savedApplication
    });
  } catch (error) {
    console.error('Apply for job error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server Error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Create a job
// @route   POST /api/jobs
// @access  Private/Recruiter
const createJob = async (req, res) => {
  try {
    const job = new Job({
      ...req.body,
      recruiter: req.user.id
    });

    const createdJob = await job.save();
    res.status(201).json(createdJob);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get all jobs
// @route   GET /api/jobs
// @access  Public
const getJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ status: 'open' })
      .populate('recruiter', 'name email')
      .sort('-createdAt');
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get job by ID
// @route   GET /api/jobs/:id
// @access  Public
const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('recruiter', 'name email')
      .populate('applicants.user', 'name email');

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    res.json(job);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update job
// @route   PUT /api/jobs/:id
// @access  Private/Recruiter
const updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    if (job.recruiter.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized to update this job' });
    }

    const updatedJob = await Job.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    res.json(updatedJob);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
// In jobsController.js
const getApplicationStatus = async (req, res) => {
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
};

// @desc    Delete job
// @route   DELETE /api/jobs/:id
// @access  Private/Recruiter
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    if (job.recruiter.toString() !== req.user.id) {
      return res.status(401).json({ message: 'Not authorized to delete this job' });
    }

    await Job.deleteOne({ _id: job._id });
    res.json({ message: 'Job removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
  applyForJob,
  getMyApplications,
  getRecommendedJobs
};