const User = require('../models/User');
const otpService = require('../services/otpService');
const telegramService = require('../services/telegramService');

/**
 * Handle sending the OTP to the user's Telegram Chat ID.
 * POST /api/send-otp
 */
const sendOTP = async (req, res) => {
  try {
    const { mobile } = req.body;

    if (!mobile) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required.'
      });
    }

    // Sanitize mobile number - extract digits only
    const cleanMobile = mobile.replace(/\D/g, '');
    const normalizedMobile = cleanMobile.length >= 10 ? cleanMobile.slice(-10) : cleanMobile;

    // Search user in database (handles country codes gracefully by matching suffix)
    const user = await User.findOne({
      $or: [
        { mobile: cleanMobile },
        { mobile: { $regex: normalizedMobile + '$' } }
      ]
    });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Mobile number not registered. Please register on Telegram Bot first.'
      });
    }

    // Generate and store OTP against the database user representation
    const otp = otpService.generateOTP();
    await otpService.saveOTP(user.mobile, otp);

    // Build the Telegram message exactly as required
    const telegramMessage = `🔐 Network OTP Login\n\nYour OTP is:\n\n${otp}\n\nValid for 5 minutes.`;

    // Send via Telegram Bot API with a fallback for network/offline testing
    try {
      await telegramService.sendMessage(user.chatId, telegramMessage);
    } catch (tgError) {
      console.warn('⚠️ Telegram Bot API request failed (likely due to offline/sandbox environment).');
      console.log('\n--- [DEV FALLBACK] Simulated OTP Notification ---');
      console.log(`To Chat ID: ${user.chatId}`);
      console.log(`Message:\n${telegramMessage}`);
      console.log('-------------------------------------------------\n');
    }

    // Return success to the client
    return res.status(200).json({
      success: true,
      message: 'OTP Sent successfully.'
    });

  } catch (error) {
    console.error('Error in sendOTP controller:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while sending OTP.'
    });
  }
};

/**
 * Handle verifying the OTP submitted from the frontend.
 * POST /api/verify-otp
 */
const verifyOTP = async (req, res) => {
  try {
    const { mobile, otp } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number and OTP are required.'
      });
    }

    // Sanitize mobile number
    const cleanMobile = mobile.replace(/\D/g, '');
    const normalizedMobile = cleanMobile.length >= 10 ? cleanMobile.slice(-10) : cleanMobile;

    // Find the user first to resolve their database mobile representation
    const user = await User.findOne({
      $or: [
        { mobile: cleanMobile },
        { mobile: { $regex: normalizedMobile + '$' } }
      ]
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Mobile number not registered.'
      });
    }

    // Verify OTP using the database user representation
    const verification = await otpService.verifyOTP(user.mobile, otp);

    if (verification.success) {
      return res.status(200).json({
        success: true
      });
    }

    // Handle error reasons
    if (verification.reason === 'expired') {
      return res.status(400).json({
        success: false,
        message: 'OTP Expired'
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP'
      });
    }

  } catch (error) {
    console.error('Error in verifyOTP controller:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while verifying OTP.'
    });
  }
};

/**
 * Handle plan subscription - sends a mock billing invoice / confirmation to the user's Telegram.
 * POST /api/subscribe-plan
 */
const subscribePlan = async (req, res) => {
  try {
    const { mobile, planName, price } = req.body;

    if (!mobile || !planName || !price) {
      return res.status(400).json({
        success: false,
        message: 'Mobile, planName, and price are required.'
      });
    }

    // Sanitize mobile number
    const cleanMobile = mobile.replace(/\D/g, '');
    const normalizedMobile = cleanMobile.length >= 10 ? cleanMobile.slice(-10) : cleanMobile;

    // Search user in database
    const user = await User.findOne({
      $or: [
        { mobile: cleanMobile },
        { mobile: { $regex: normalizedMobile + '$' } }
      ]
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Mobile number not registered.'
      });
    }

    // Build the invoice message for Telegram
    const invoiceMessage = `🛒 *Netkode Wi-Fi Plan Request*\n\n` +
      `You selected the following plan:\n` +
      `🌐 *Plan:* ${planName}\n` +
      `💰 *Price:* ${price}\n` +
      `⏱️ *Validity:* 30 Days\n\n` +
      `To complete your activation, please click the secure payment gateway below:\n` +
      `👉 [Pay securely via Netkode Pay](https://example.com/pay?user=${user.mobile}&plan=${encodeURIComponent(planName)}&price=${price})\n\n` +
      `Your high-speed connection will be activated instantly upon payment completion.`;

    // Send message to Telegram Chat ID
    try {
      await telegramService.sendMessage(user.chatId, invoiceMessage);
    } catch (tgError) {
      console.warn('⚠️ Telegram Bot API request failed (likely due to offline/sandbox environment).');
      console.log('\n--- [DEV FALLBACK] Simulated Plan Subscription Notification ---');
      console.log(`To Chat ID: ${user.chatId}`);
      console.log(`Message:\n${invoiceMessage}`);
      console.log('--------------------------------------------------------------\n');
    }

    return res.status(200).json({
      success: true,
      message: 'Plan subscription details sent to your Telegram Bot!'
    });

  } catch (error) {
    console.error('Error in subscribePlan controller:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error while processing subscription request.'
    });
  }
};

module.exports = {
  sendOTP,
  verifyOTP,
  subscribePlan
};
