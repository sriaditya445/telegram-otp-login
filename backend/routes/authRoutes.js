const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const telegramController = require('../controllers/telegramController');

// Send OTP Route
router.post('/sendOTP', authController.sendOTP);

// Verify OTP Route
router.post('/verifyOTP', authController.verifyOTP);

// Bot Status Route
router.get('/bot-status', telegramController.getBotStatus);

// Plan Subscription Route
router.post('/subscribe-plan', authController.subscribePlan);

module.exports = router;
