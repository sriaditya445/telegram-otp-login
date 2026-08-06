const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
  mobile: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  otp: {
    type: String,
    required: true,
    trim: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Configure TTL (Time-To-Live) index on expiresAt field.
// Documents will be automatically removed by MongoDB when the current time is greater than expiresAt.
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Explicitly specify the collection name 'otp' as requested
module.exports = mongoose.model('OTP', otpSchema, 'otp');
