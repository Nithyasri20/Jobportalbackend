const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');

// @desc    Get jobseeker profile
// @route   GET /api/jobseeker/profile
// @access  Private/Jobseeker
exports.getProfile = async (req, res) => {
  try {
    console.log('Fetching profile for user:', req.user.id);
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate('applications', 'status job')
      .populate('skills');
    
    if (!user) {
      console.log('User not found');
      return res.status(404).json({ message: 'User not found' });
    }
    
    console.log('Profile found:', { id: user._id, name: user.name });
    res.json(user);
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ 
      message: 'Server Error',
      error: error.message 
    });
  }
};

// @desc    Update jobseeker profile
// @route   PUT /api/jobseeker/profile
// @access  Private/Jobseeker
exports.updateProfile = async (req, res) => {
  console.log('Update profile request received:', { 
    userId: req.user.id, 
    body: req.body 
  });

  const {
    name,
    email,
    phone,
    location,
    bio,
    skills,
    experience,
    education,
    resume
  } = req.body;

  try {
    // Build profile fields
    const profileFields = {
      name,
      email,
      ...(phone !== undefined && { phone }),
      ...(location !== undefined && { location }),
      ...(bio !== undefined && { bio }),
      ...(skills !== undefined && { 
        skills: Array.isArray(skills) ? skills : (skills ? skills.split(',').map(skill => skill.trim()) : []) 
      }),
      ...(experience !== undefined && { 
        experience: Array.isArray(experience) ? experience : [experience] 
      }),
      ...(education !== undefined && { 
        education: Array.isArray(education) ? education : [education] 
      }),
      ...(resume !== undefined && { resume })
    };

    console.log('Updating profile with fields:', profileFields);

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: profileFields },
      { 
        new: true, 
        runValidators: true,
        context: 'query' // Required for proper validation
      }
    ).select('-password');

    if (!user) {
      console.error('User not found for update:', req.user.id);
      return res.status(404).json({ message: 'User not found' });
    }

    console.log('Profile updated successfully:', { userId: user._id, email: user.email });
    res.json(user);
  } catch (error) {
    console.error('Profile update error:', {
      error: error.message,
      stack: error.stack,
      name: error.name
    });
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({ 
        message: 'Validation Error',
        errors: Object.values(error.errors).map(e => e.message)
      });
    }

    // Handle duplicate key errors (e.g., duplicate email)
    if (error.code === 11000) {
      return res.status(400).json({ 
        message: 'Duplicate field value entered',
        field: Object.keys(error.keyPattern)[0]
      });
    }

    res.status(500).json({ 
      message: 'Server Error',
      ...(process.env.NODE_ENV === 'development' && { error: error.message })
    });
  }
};

// @desc    Get all jobs matching jobseeker's skills
// @route   GET /api/jobseeker/jobs
// @access  Private/Jobseeker
exports.getMatchingJobs = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    // Find jobs that match the jobseeker's skills
    const jobs = await Job.find({
      $or: [
        { skills: { $in: user.skills } },
        { status: 'active' }
      ]
    })
    .sort('-createdAt')
    .populate('recruiter', 'companyName logo');

    res.json(jobs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get jobseeker's applications
// @route   GET /api/jobseeker/applications
// @access  Private/Jobseeker
exports.getMyApplications = async (req, res) => {
  try {
    console.log('Fetching applications for user:', req.user.id);
    
    // Find all jobs where the current user is in the applicants array
    const jobs = await Job.find({
      'applicants.user': req.user.id
    })
    .populate('recruiter', 'name company')
    .sort({ 'applicants.appliedAt': -1 });

    // Format the response to include application status and job details
    const applications = jobs.flatMap(job => {
      const application = job.applicants.find(app => 
        app.user && app.user.toString() === req.user.id.toString()
      );
      
      if (!application) return [];
      
      return {
        _id: job._id,
        jobId: job._id,
        title: job.title,
        company: job.recruiter?.company || 'Company not specified',
        location: job.location,
        status: application.status || 'applied',
        appliedAt: application.appliedAt,
        updatedAt: application.updatedAt || application.appliedAt,
        recruiter: job.recruiter ? {
          _id: job.recruiter._id,
          name: job.recruiter.name,
          company: job.recruiter.company
        } : null
      };
    });

    console.log(`Found ${applications.length} applications for user ${req.user.id}`);
    
    res.status(200).json({
      success: true,
      count: applications.length,
      data: applications
    });
  } catch (error) {
    console.error('Error fetching applications:', {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id
    });
    res.status(500).json({ 
      success: false,
      message: 'Server error while fetching applications',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
