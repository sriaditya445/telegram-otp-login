const { TelegramBot } = require('node-telegram-bot-api');
const User = require('../models/User');

let bot = null;

/**
 * Checks if the bot token is missing or a placeholder.
 */
const isSimulatorMode = () => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  return !token || token === 'YOUR_TELEGRAM_BOT_TOKEN_HERE' || token.trim() === '';
};

/**
 * Send a message via Telegram Bot API sendMessage()
 * @param {string} chatId - Telegram chat ID of the user
 * @param {string} text - Message text to send
 */
const sendMessage = async (chatId, text) => {
  if (isSimulatorMode()) {
    console.log('\n--- [SIMULATOR MODE] Telegram Bot sendMessage() ---');
    console.log(`To Chat ID: ${chatId}`);
    console.log(`Message:\n${text}`);
    console.log('---------------------------------------------------\n');
    return { success: true, simulated: true };
  }

  try {
    if (!bot) {
      initBot();
    }
    await bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
    console.log(`📬 Message successfully sent to Telegram Chat ID: ${chatId}`);
    return { success: true };
  } catch (error) {
    console.error(`❌ Failed to send Telegram message to ${chatId}:`, error.message);
    throw error;
  }
};

/**
 * Initializes and starts the Telegram bot long polling listener.
 */
const initBot = () => {
  if (isSimulatorMode()) {
    console.log('⚠️ TELEGRAM_BOT_TOKEN not provided. Telegram Bot running in SIMULATOR mode.');
    return;
  }

  if (bot) return;

  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const botOptions = { polling: true };

    if (process.env.TELEGRAM_API_BASE_URL) {
      botOptions.baseApiUrl = process.env.TELEGRAM_API_BASE_URL;
      console.log(`🤖 Telegram Bot configured to use base API URL: ${botOptions.baseApiUrl}`);
    }

    if (process.env.TELEGRAM_PROXY) {
      const proxyUrl = process.env.TELEGRAM_PROXY;
      console.log(`🤖 Telegram Bot routing requests via proxy: ${proxyUrl}`);
      
      if (proxyUrl.startsWith('socks')) {
        const { SocksProxyAgent } = require('socks-proxy-agent');
        botOptions.request = {
          agent: new SocksProxyAgent(proxyUrl)
        };
      } else if (proxyUrl.startsWith('http')) {
        const { HttpsProxyAgent } = require('https-proxy-agent');
        botOptions.request = {
          agent: new HttpsProxyAgent(proxyUrl)
        };
      }
    }

    bot = new TelegramBot(token, botOptions);
    console.log('🤖 Telegram Bot Service successfully initialized and polling started.');

    // Step 1 - Handle /start command
    bot.onText(/\/start/, async (msg) => {
      const chatId = msg.chat.id.toString();
      const welcomeText = `👋 Welcome to Network OTP Login.\n\nPlease enter your mobile number.`;
      
      try {
        await sendMessage(chatId, welcomeText);
      } catch (err) {
        console.error('Error sending welcome message:', err.message);
      }
    });

    // Step 1 - Handle mobile number registration
    bot.on('message', async (msg) => {
      if (!msg.text) return;
      const text = msg.text.trim();

      // Skip slash commands like /start
      if (text.startsWith('/')) return;

      const chatId = msg.chat.id.toString();

      // Clean mobile number - extract digits
      const mobile = text.replace(/\D/g, '');

      // Basic validation: Check if it's a valid mobile number (e.g. 10 digits)
      if (mobile.length < 10 || mobile.length > 15) {
        const errorMsg = `❌ Invalid mobile number format. Please enter a valid mobile number (10-15 digits, digits only).`;
        try {
          await sendMessage(chatId, errorMsg);
        } catch (err) {
          console.error('Error sending validation error message:', err.message);
        }
        return;
      }

      try {
        // Upsert logic: Update chatId if the mobile is already registered, or insert a new user
        const existingUser = await User.findOne({ mobile });
        if (existingUser) {
          existingUser.chatId = chatId;
          existingUser.createdAt = new Date();
          await existingUser.save();
        } else {
          const newUser = new User({
            mobile,
            chatId,
            createdAt: new Date()
          });
          await newUser.save();
        }

        console.log(`✅ Successfully linked Mobile: ${mobile} with Chat ID: ${chatId}`);

        const successMsg = `✅ Registration Successful.\n\nYour Telegram account has been linked successfully.`;
        await sendMessage(chatId, successMsg);

      } catch (dbError) {
        console.error('Database error in Telegram registration flow:', dbError.message);
        try {
          await sendMessage(chatId, `❌ Registration failed due to database error. Please try again.`);
        } catch (sendErr) {
          console.error('Error sending database error feedback to Telegram:', sendErr.message);
        }
      }
    });

    bot.on('polling_error', (error) => {
      console.log('🤖 Telegram Polling error:', error.message);
    });

  } catch (error) {
    console.error('❌ Failed to initialize Telegram Bot:', error.message);
  }
};

module.exports = {
  initBot,
  sendMessage,
  isSimulatorMode
};
