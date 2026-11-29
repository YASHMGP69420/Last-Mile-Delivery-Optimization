const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');
const { authRateLimiter } = require('../middleware/rateLimiter');

// Public endpoints
router.post('/login', authRateLimiter, authController.login);
router.post('/demo-login', authRateLimiter, authController.demoLogin);
router.get('/otp/providers', authController.getOtpProviders);
router.post('/otp/send', authRateLimiter, authController.sendOtp);
router.post('/otp/verify', authRateLimiter, authController.verifyOtp);
router.post('/otp/login', authRateLimiter, authController.otpLogin);
router.post('/register', authRateLimiter, authController.register);
router.post('/google', authRateLimiter, authController.googleAuth);
router.post('/refresh', authController.refresh);

// Authenticated endpoints
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);
router.put('/password', authenticate, authController.updatePassword);

// Admin-only user provisioning
router.post('/users', authenticate, authorize(ROLES.ADMIN), authController.provisionUser);

module.exports = router;
