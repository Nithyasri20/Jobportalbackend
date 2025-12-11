// server/models/Job.js
const mongoose = require('mongoose');

// Subdocument schema for applicants
const applicantSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  resume: {
    type: String
  },
  status: {
    type: String,
    enum: ['applied', 'reviewed', 'interviewed', 'accepted', 'rejected'],
    default: 'applied'
  },
  appliedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });   // <-- VERY IMPORTANT (this creates applicant._id)
                     // Without this, updating status will fail.

const jobSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a job title'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Please add a job description']
  },
  requirements: {
    type: [String],
    required: [true, 'Please add job requirements']
  },
  location: {
    type: String,
    required: [true, 'Please add job location']
  },
  salary: {
    type: Number,
    default: 0
  },
  jobType: {
    type: String,
    enum: ['Full-time', 'Part-time', 'Contract', 'Internship'],
    required: true
  },

  recruiter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  status: {
    type: String,
    enum: ['open', 'closed', 'draft'],
    default: 'draft'
  },

  applicants: [applicantSchema],   // <-- Use subdocument schema here

  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Job', jobSchema);
