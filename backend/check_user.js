require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const check = async () => {
  try {
    const connUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/telegram_otp_db';
    await mongoose.connect(connUri);
    console.log('📡 Connected to database.');

    const user = await User.findOne({ mobile: '9490944675' });
    if (user) {
      console.log('✅ Found registered user:');
      console.log(JSON.stringify(user, null, 2));
    } else {
      console.log('❌ Mobile number 9490944675 is NOT registered in database yet.');
      
      // Let's seed it with a mock Chat ID so they can log in
      const mockUser = new User({
        mobile: '9490944675',
        chatId: '8821469266', // Mock Chat ID
        createdAt: new Date()
      });
      await mockUser.save();
      console.log('🌱 Successfully seeded user 9490944675 in database.');
    }

    await mongoose.disconnect();
  } catch (error) {
    console.error('Error:', error.message);
  }
};

check();
