require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/database');
const telegramService = require('./services/telegramService');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for all routes (to allow smooth frontend connections)
app.use(cors());

// Body parser middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static assets
app.use(express.static(path.join(__dirname, '../frontend')));

// Mount API routes
app.use('/', authRoutes);

// Fallback to index.html for undefined frontend routes (Single Page Application fallback)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Bootstrap application
const bootstrap = async () => {
  try {
    // 1. Connect database
    await connectDB();

    // 2. Start Telegram bot polling
    telegramService.initBot();

    // 3. Listen for requests
    app.listen(PORT, () => {
      console.log(`====================================================`);
      console.log(`🚀 Telegram OTP Login backend is running on port ${PORT}`);
      console.log(`🌐 Frontend UI available at http://localhost:${PORT}`);
      console.log(`====================================================`);
    });
  } catch (error) {
    console.error('❌ Failed to bootstrap application:', error.message);
    process.exit(1);
  }
};

bootstrap();
