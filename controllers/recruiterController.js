// // server/controllers/recruiterController.js
// const Job = require('../models/Job');
// const User = require('../models/User');
// const asyncHandler = require('express-async-handler');

// // @desc    Post a new job
// // @route   POST /api/recruiter/jobs
// // @access  Private (Recruiter)
// exports.postJob = asyncHandler(async (req, res) => {
//   console.log('Received job data:', JSON.stringify(req.body, null, 2));
//   console.log('Authenticated user:', req.user ? req.user.id : 'No user found');

//   try {
//     // Validate required fields
//     const requiredFields = ['title', 'description', 'requirements', 'jobType'];
//     const missingFields = requiredFields.filter(field => !req.body[field]);
    
//     if (missingFields.length > 0) {
//       console.log('Missing required fields:', missingFields);
//       return res.status(400).json({
//         success: false,
//         message: `Missing required fields: ${missingFields.join(', ')}`
//       });
//     }

//     // Process requirements - handle both string and array inputs
//     let requirements = [];
//     if (Array.isArray(req.body.requirements)) {
//       requirements = req.body.requirements;
//     } else if (typeof req.body.requirements === 'string') {
//       requirements = req.body.requirements
//         .split(',')
//         .map(item => item.trim())
//         .filter(Boolean);
//     }

//     // Create job with all required fields
//     const jobData = {
//       title: req.body.title?.trim(),
//       description: req.body.description?.trim(),
//       requirements: requirements,
//       location: (req.body.location || 'Remote').trim(),
//       salary: req.body.salary ? Number(req.body.salary) : 0,
//       jobType: req.body.jobType,
//       status: req.body.status || 'active',
//       recruiter: req.user.id
//     };

//     console.log('Creating job with data:', jobData);
    
//     const job = await Job.create(jobData);

//     console.log('Job created successfully:', job);
    
//     res.status(201).json({
//       success: true,
//       data: job
//     });
//   } catch (error) {
//     console.error('Error in postJob:', {
//       message: error.message,
//       name: error.name,
//       stack: error.stack,
//       code: error.code,
//       keyPattern: error.keyPattern,
//       keyValue: error.keyValue
//     });
    
//     // Handle duplicate key errors
//     if (error.code === 11000) {
//       return res.status(400).json({
//         success: false,
//         message: 'A job with this title already exists'
//       });
//     }

//     // Handle validation errors
//     if (error.name === 'ValidationError') {
//       const messages = Object.values(error.errors).map(val => val.message);
//       return res.status(400).json({
//         success: false,
//         message: 'Validation error',
//         errors: messages
//       });
//     }

//     res.status(500).json({
//       success: false,
//       message: 'Server Error',
//       error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
//     });
//   }
// });

// // @desc    Get all jobs posted by recruiter
// // @route   GET /api/recruiter/jobs
// // @access  Private (Recruiter)
// exports.getPostedJobs = asyncHandler(async (req, res) => {
//   try {
//     console.log('Fetching jobs for recruiter:', req.user.id);
    
//     const jobs = await Job.find({ recruiter: req.user.id })
//       .sort({ createdAt: -1 });

//     console.log(`Found ${jobs.length} jobs for recruiter ${req.user.id}`);
    
//     res.status(200).json({
//       success: true,
//       count: jobs.length,
//       data: jobs
//     });
//   } catch (error) {
//     console.error('Error fetching jobs:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Error fetching jobs',
//       error: error.message
//     });
//   }
// });

// // @desc    Get a single job
// // @route   GET /api/recruiter/jobs/:jobId
// // @access  Private (Recruiter)
// exports.getJob = asyncHandler(async (req, res) => {
//   try {
//     const job = await Job.findById(req.params.jobId);
    
//     if (!job) {
//       return res.status(404).json({
//         success: false,
//         message: 'Job not found'
//       });
//     }

//     // Check if the job belongs to the current user
//     if (job.recruiter.toString() !== req.user.id) {
//       return res.status(403).json({
//         success: false,
//         message: 'Not authorized to view this job'
//       });
//     }

//     res.status(200).json({
//       success: true,
//       data: job
//     });
//   } catch (error) {
//     console.error('Error fetching job:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error',
//       error: error.message
//     });
//   }
// });

// // @desc    Get applications for a job
// // @route   GET /api/recruiter/jobs/:jobId/applications
// // @access  Private (Recruiter)
// exports.getJobApplications = asyncHandler(async (req, res) => {
//   try {
//     console.log('Fetching applications for job:', req.params.jobId);
    
//     const job = await Job.findById(req.params.jobId)
//       .select('applicants title recruiter')
//       .populate({
//         path: 'applicants.user',
//         select: 'name email resume' // Include resume field if it exists
//       })
//       .populate('recruiter', 'id'); // Ensure we can check the recruiter

//     if (!job) {
//       console.log('Job not found:', req.params.jobId);
//       return res.status(404).json({
//         success: false,
//         message: 'Job not found'
//       });
//     }

//     // Verify the current user is the job's recruiter
//     if (job.recruiter._id.toString() !== req.user.id) {
//       console.log('Unauthorized access attempt. Job recruiter:', job.recruiter._id, 'Current user:', req.user.id);
//       return res.status(403).json({
//         success: false,
//         message: 'Not authorized to access applications for this job'
//       });
//     }

//     console.log('Found applications:', job.applicants);
    
//     // Format the response data
//     const applications = job.applicants.map(app => ({
//       _id: app._id,
//       user: app.user,
//       status: app.status || 'pending',
//       appliedAt: app.appliedAt || new Date(),
//       coverLetter: app.coverLetter || '',
//       // Add any other fields you need
//     }));

//     res.status(200).json({
//       success: true,
//       data: applications,
//       jobTitle: job.title
//     });

//   } catch (error) {
//     console.error('Error in getJobApplications:', {
//       error: error.message,
//       stack: error.stack,
//       jobId: req.params.jobId,
//       userId: req.user?.id
//     });
    
//     res.status(500).json({
//       success: false,
//       message: 'Error fetching job applications',
//       error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
//     });
//   }
// });

// // @desc    Update a job
// // @route   PUT /api/recruiter/jobs/:jobId
// // @access  Private (Recruiter)
// exports.updateJob = asyncHandler(async (req, res) => {
//   try {
//     const jobId = req.params.jobId;
//     console.log('Updating job with ID:', jobId, 'with data:', req.body);

//     // Find the job
//     const job = await Job.findById(jobId);

//     if (!job) {
//       console.log('Job not found with ID:', jobId);
//       return res.status(404).json({
//         success: false,
//         message: 'Job not found'
//       });
//     }

//     // Check if the job belongs to the current user
//     if (job.recruiter.toString() !== req.user.id) {
//       return res.status(403).json({
//         success: false,
//         message: 'Not authorized to update this job'
//       });
//     }

//     // Process requirements if provided
//     if (req.body.requirements) {
//       if (Array.isArray(req.body.requirements)) {
//         job.requirements = req.body.requirements;
//       } else if (typeof req.body.requirements === 'string') {
//         job.requirements = req.body.requirements
//           .split(',')
//           .map(item => item.trim())
//           .filter(Boolean);
//       }
//     }

//     // Update other fields if provided
//     if (req.body.title) job.title = req.body.title.trim();
//     if (req.body.description) job.description = req.body.description.trim();
//     if (req.body.location) job.location = req.body.location.trim();
//     if (req.body.salary) job.salary = Number(req.body.salary);
//     if (req.body.jobType) job.jobType = req.body.jobType;
//     if (req.body.status) job.status = req.body.status;

//     // Save the updated job
//     const updatedJob = await job.save();

//     console.log('Job updated successfully:', updatedJob);
    
//     res.status(200).json({
//       success: true,
//       data: updatedJob
//     });
//   } catch (error) {
//     console.error('Error updating job:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Error updating job',
//       error: error.message
//     });
//   }
// });

// // @desc    Update application status
// // @route   PUT /api/recruiter/applications/:applicationId
// // @access  Private (Recruiter)
// // @desc    Update application status
// // @route   PUT /api/recruiter/applications/:applicationId
// // @access  Private (Recruiter)
// // @desc    Update application status
// // @route   PUT /api/recruiter/applications/:applicationId
// // @access  Private (Recruiter)
// exports.updateApplicationStatus = asyncHandler(async (req, res) => {
//   try {
//     const { status } = req.body;
//     const applicationId = req.params.applicationId;

//     const validStatuses = ['applied', 'reviewed', 'interviewed', 'accepted', 'rejected'];
//     if (!status || !validStatuses.includes(status)) {
//       return res.status(400).json({
//         success: false,
//         message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
//         received: status
//       });
//     }

//     // Find the job containing the application
//     const job = await Job.findOne({ 'applicants._id': applicationId })
//       .populate('applicants.user', 'name email'); // populate only user

//     if (!job) {
//       return res.status(404).json({
//         success: false,
//         message: 'Job application not found'
//       });
//     }

//     // Check if the logged-in recruiter owns this job
//     if (job.recruiter.toString() !== req.user.id) {
//       return res.status(403).json({
//         success: false,
//         message: 'Not authorized to update this application'
//       });
//     }

//     // Update the application
//     const application = job.applicants.id(applicationId);
//     if (!application) {
//       return res.status(404).json({
//         success: false,
//         message: 'Application not found in job'
//       });
//     }

//     application.status = status;
//     application.updatedAt = new Date();

//     job.markModified('applicants');
//     await job.save();

//     return res.status(200).json({
//       success: true,
//       data: {
//         _id: application._id,
//         user: application.user,
//         status: application.status,
//         appliedAt: application.appliedAt,
//         updatedAt: application.updatedAt
//       }
//     });
//   } catch (error) {
//     console.error('Error updating application status:', error);
//     return res.status(500).json({
//       success: false,
//       message: 'Error updating application status',
//       error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
//     });
//   }
// });

// // @desc    Delete a job
// // @route   DELETE /api/recruiter/jobs/:jobId
// // @access  Private (Recruiter)
// exports.deleteJob = asyncHandler(async (req, res) => {
//   try {
//     const jobId = req.params.jobId;
//     console.log('Attempting to delete job with ID:', jobId);
    
//     const job = await Job.findById(jobId);

//     if (!job) {
//       console.log('Job not found with ID:', jobId);
//       return res.status(404).json({
//         success: false,
//         message: 'Job not found',
//         jobId: jobId
//       });
//     }

//     // Check if the job belongs to the logged-in recruiter
//     if (job.recruiter.toString() !== req.user.id) {
//       return res.status(401).json({
//         success: false,
//         message: 'Not authorized to delete this job'
//       });
//     }

//     // Use deleteOne() instead of remove()
//     await Job.deleteOne({ _id: jobId });

//     res.status(200).json({
//       success: true,
//       message: 'Job deleted successfully',
//       data: {}
//     });
//   } catch (error) {
//     console.error('Error deleting job:', error);
//     res.status(500).json({
//       success: false,
//       message: 'Server error',
//       error: error.message
//     });
//   }
// });

// server/controllers/recruiterController.js
const Job = require('../models/Job');
const User = require('../models/User');
const asyncHandler = require('express-async-handler');

// @desc    Post a new job
// @route   POST /api/recruiter/jobs
// @access  Private (Recruiter)
exports.postJob = asyncHandler(async (req, res) => {
  console.log('Received job data:', JSON.stringify(req.body, null, 2));
  console.log('Authenticated user:', req.user ? req.user.id : 'No user found');

  try {
    const requiredFields = ['title', 'description', 'requirements', 'jobType'];
    const missingFields = requiredFields.filter(field => !req.body[field]);

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(', ')}`
      });
    }

    let requirements = [];
    if (Array.isArray(req.body.requirements)) {
      requirements = req.body.requirements;
    } else if (typeof req.body.requirements === 'string') {
      requirements = req.body.requirements
        .split(',')
        .map(item => item.trim())
        .filter(Boolean);
    }

    const jobData = {
      title: req.body.title?.trim(),
      description: req.body.description?.trim(),
      requirements: requirements,
      location: (req.body.location || 'Remote').trim(),
      salary: req.body.salary ? Number(req.body.salary) : 0,
      jobType: req.body.jobType,
      status: req.body.status || 'active',
      recruiter: req.user.id
    };

    const job = await Job.create(jobData);

    res.status(201).json({
      success: true,
      data: job
    });
  } catch (error) {
    console.error('Error in postJob:', error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'A job with this title already exists'
      });
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: messages
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server Error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @desc    Get all jobs posted by recruiter
// @route   GET /api/recruiter/jobs
// @access  Private (Recruiter)
exports.getPostedJobs = asyncHandler(async (req, res) => {
  try {
    const jobs = await Job.find({ recruiter: req.user.id })
      .populate({
        path: 'applicants.user',
        select: 'name email'
      })
      .sort({ createdAt: -1 });

    // Format the response to include applicants count
    const formattedJobs = jobs.map(job => ({
      ...job.toObject(),
      applicantsCount: job.applicants?.length || 0
    }));

    res.status(200).json({
      success: true,
      count: jobs.length,
      data: formattedJobs
    });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching jobs',
      error: error.message
    });
  }
});

// @desc    Get a single job
// @route   GET /api/recruiter/jobs/:jobId
// @access  Private (Recruiter)
exports.getJob = asyncHandler(async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    if (job.recruiter.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this job'
      });
    }

    res.status(200).json({
      success: true,
      data: job
    });
  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @desc    Get applications for a job
// @route   GET /api/recruiter/jobs/:jobId/applications
// @access  Private (Recruiter)
exports.getJobApplications = asyncHandler(async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId)
      .select('applicants title recruiter')
      .populate({
        path: 'applicants.user',
        select: 'name email resume'
      });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    if (!job.recruiter || job.recruiter.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access applications for this job'
      });
    }

    const applications = job.applicants.map(app => ({
      _id: app._id,
      user: app.user || null,
      status: app.status || 'pending',
      appliedAt: app.appliedAt || new Date(),
      coverLetter: app.coverLetter || ''
    }));

    res.status(200).json({
      success: true,
      data: applications,
      jobTitle: job.title
    });

  } catch (error) {
    console.error('Error in getJobApplications:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching job applications',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @desc    Update a job
// @route   PUT /api/recruiter/jobs/:jobId
// @access  Private (Recruiter)
exports.updateJob = asyncHandler(async (req, res) => {
  try {
    const jobId = req.params.jobId;
    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    if (job.recruiter.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this job'
      });
    }

    if (req.body.requirements) {
      if (Array.isArray(req.body.requirements)) {
        job.requirements = req.body.requirements;
      } else if (typeof req.body.requirements === 'string') {
        job.requirements = req.body.requirements
          .split(',')
          .map(item => item.trim())
          .filter(Boolean);
      }
    }

    ['title', 'description', 'location', 'salary', 'jobType', 'status'].forEach(field => {
      if (req.body[field]) job[field] = req.body[field];
    });

    const updatedJob = await job.save();

    res.status(200).json({
      success: true,
      data: updatedJob
    });
  } catch (error) {
    console.error('Error updating job:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating job',
      error: error.message
    });
  }
});

// @desc    Update application status
// @route   PUT /api/recruiter/applications/:applicationId
// @access  Private (Recruiter)

// @desc    Update application status
// @route   PUT /api/recruiter/applications/:applicationId
// @access  Private (Recruiter)
exports.updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const applicationId = req.params.applicationId;

  console.log('Received updateApplicationStatus request:', { applicationId, status, user: req.user?.id });

  const validStatuses = ['applied', 'reviewed', 'interviewed', 'accepted', 'rejected'];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      received: status
    });
  }

  try {
    // Find job containing this application
    const job = await Job.findOne({ 'applicants._id': applicationId })
      .populate('recruiter', '_id')
      .populate('applicants.user', 'name email resume');

    if (!job) {
      console.log('Job not found for applicationId:', applicationId);
      return res.status(404).json({
        success: false,
        message: 'Job not found for this application'
      });
    }

    // Check recruiter ownership safely
    const recruiterId = job.recruiter?._id ? job.recruiter._id.toString() : job.recruiter.toString();
    if (recruiterId !== req.user.id) {
      console.log('Unauthorized recruiter. Job recruiter:', recruiterId, 'Current user:', req.user.id);
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this application'
      });
    }

    // Find the application safely
    const application = job.applicants.id(applicationId);
    if (!application) {
      console.log('Application not found in job:', job._id, 'ApplicationId:', applicationId);
      return res.status(404).json({
        success: false,
        message: 'Application not found in this job'
      });
    }

    // Update status
    application.status = status;
    application.updatedAt = new Date();

    job.markModified('applicants');
    await job.save();

    console.log('Application status updated successfully:', { applicationId, status });

    // Return updated application
    return res.status(200).json({
      success: true,
      data: {
        _id: application._id,
        user: application.user,
        status: application.status,
        appliedAt: application.appliedAt,
        updatedAt: application.updatedAt
      }
    });
  } catch (error) {
    console.error('Error in updateApplicationStatus:', {
      message: error.message,
      stack: error.stack,
      applicationId,
      userId: req.user?.id
    });

    return res.status(500).json({
      success: false,
      message: 'Error updating application status',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});


// @desc    Delete a job
// @route   DELETE /api/recruiter/jobs/:jobId
// @access  Private (Recruiter)
exports.deleteJob = asyncHandler(async (req, res) => {
  try {
    const jobId = req.params.jobId;
    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    if (job.recruiter.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this job'
      });
    }

    await Job.deleteOne({ _id: jobId });

    res.status(200).json({
      success: true,
      message: 'Job deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting job:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});
