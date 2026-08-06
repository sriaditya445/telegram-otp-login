const crypto = require('crypto');
const OTP = require('../models/OTP');

/**
 * Generate a random 6-digit OTP
 * @returns {string} 6-digit OTP string
 */
const generateOTP = () => {
  // Use crypto for cryptographically secure random integers
  const num = crypto.randomInt(100000, 999999);
  return num.toString();
};

/**
 * Store the generated OTP inside MongoDB with a 5-minute expiry
 * @param {string} mobile - Registered mobile number
 * @param {string} otp - Generated 6-digit OTP code
 * @returns {Promise<Object>} Saved OTP document
 */
const saveOTP = async (mobile, otp) => {
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes in milliseconds
  
  // Use findOneAndUpdate with upsert to avoid duplicate key errors if resending OTP
  const otpDoc = await OTP.findOneAndUpdate(
    { mobile },
    { otp, expiresAt, createdAt: new Date() },
    { new: true, upsert: true }
  );

  return otpDoc;
};

/**
 * Verify the OTP against MongoDB.
 * @param {string} mobile - Mobile number
 * @param {string} enteredOtp - Entered OTP code
 * @returns {Promise<Object>} { success: boolean, reason?: string }
 */
const verifyOTP = async (mobile, enteredOtp) => {
  const otpRecord = await OTP.findOne({ mobile });

  if (!otpRecord) {
    // If not found in database, it's either expired/deleted or never requested
    return { success: false, reason: 'expired' };
  }

  // Double check manual expiry in case MongoDB TTL has not run yet (runs periodically every 60s)
  const now = new Date();
  if (now > otpRecord.expiresAt) {
    // Manual deletion of expired OTP
    await OTP.deleteOne({ _id: otpRecord._id });
    return { success: false, reason: 'expired' };
  }

  if (otpRecord.otp !== enteredOtp) {
    return { success: false, reason: 'invalid' };
  }

  // OTP is correct - delete it as requested
  await OTP.deleteOne({ _id: otpRecord._id });
  return { success: true };
};

module.exports = {
  generateOTP,
  saveOTP,
  verifyOTP
};
