const telegramService = require('../services/telegramService');

/**
 * Get Telegram bot status info
 * GET /api/bot-status
 */
const getBotStatus = async (req, res) => {
  try {
    const isSimulated = telegramService.isSimulatorMode();
    return res.status(200).json({
      success: true,
      bot: {
        username: process.env.TELEGRAM_BOT_USERNAME || 'NetworkOtpLogin_bot',
        status: isSimulated ? 'Simulator Mode (No Token)' : 'Active (Polling)',
        polling: !isSimulated
      }
    });
  } catch (error) {
    console.error('Error fetching bot status:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve bot status.'
    });
  }
};

module.exports = {
  getBotStatus
};
