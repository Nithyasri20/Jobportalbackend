// server/routes/auth.js
const express = require('express');
const router = express.Router();
const { check } = require('express-validator');

const { 
  register, 
  login, 
  getUserProfile, 
  logout 
} = require('../controllers/authcontroller');

const { protect } = require('../middleware/auth');

// REGISTER
router.post(
  '/register',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
    check('role', 'Please specify user role').isIn(['jobseeker', 'recruiter'])
  ],
  register
);

// LOGIN
router.post(
  '/login',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password is required').exists()
  ],
  login
);

// GET LOGGED-IN USER PROFILE
router.get('/me', protect, getUserProfile);

// LOGOUT
router.get('/logout', protect, logout);

module.exports = router;
