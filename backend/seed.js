require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const seed = async () => {
  try {
    const connUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/telegram_otp_login';
    await mongoose.connect(connUri);
    console.log('📡 Connected to MongoDB to seed user.');

    // Remove any existing user with the same mobile
    await User.deleteMany({ mobile: '9390639470' });

    const mockUser = new User({
      mobile: '9390639470',
      chatId: '8821469266',
      createdAt: new Date()
    });

    await mockUser.save();
    console.log('✅ Mock user registered successfully:');
    console.log(JSON.stringify(mockUser, null, 2));

    await mongoose.disconnect();
    console.log('📡 Disconnected from MongoDB.');
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
  }
};

seed();
