# Telegram OTP Login System

A modern, responsive, and secure Telegram OTP Authentication System. It enables users to link their phone number to their Telegram account, request a cryptographically secure 6-digit OTP code on the web interface, and receive the OTP in real-time through a Telegram Bot.

Built with Express, MongoDB (Mongoose), HTML/CSS (Glassmorphism), and the official Telegram Bot API.

---

## 📂 Project Structure

```
telegram-otp-login/
├── frontend/
│   ├── index.html        # Main OTP login interface with responsive views
│   ├── dashboard.html    # Success dashboard (session-protected)
│   ├── style.css         # Glassmorphism styling and keyframe animations
│   └── app.js            # Frontend logic, verification, timers & auto-tabbing
└── backend/
    ├── package.json      # Dependencies and execution scripts
    ├── server.js         # Entry server file (Express init & Bot loader)
    ├── .env              # Environment configurations (Port, DB, Bot token)
    ├── config/
    │   └── database.js   # Mongoose connection client
    ├── models/
    │   ├── User.js       # User schema (mobile, chatId)
    │   └── OTP.js        # OTP transient schema with MongoDB TTL index
    ├── controllers/
    │   ├── authController.js     # Controllers for sending and verifying OTP
    │   └── telegramController.js # Controller for bot connection status
    ├── routes/
    │   └── authRoutes.js         # API endpoint routes
    └── services/
        ├── telegramService.js    # Bot polling, registration, and message routing
        └── otpService.js         # OTP secure generation, saving, and checking
```

---

## ⚙️ Configuration Setup

1. Open `/backend/.env` file.
2. Edit or add the configuration parameters:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/telegram_otp_login
TELEGRAM_BOT_TOKEN=YOUR_TELEGRAM_BOT_TOKEN_HERE
```

### 💡 Offline Simulator Mode (No Token Required)
If you leave `TELEGRAM_BOT_TOKEN` as `YOUR_TELEGRAM_BOT_TOKEN_HERE` or empty, the backend will automatically initialize in **Simulator Mode**:
- You don't need a live Telegram bot to run and test the codebase.
- The console will output a prompt showing when messages or OTP codes are sent.
- User registration can be seeded in MongoDB, or simulated through direct database entries.

---

## 🚀 Running the Project

### 1. Start the Backend Server
Open your terminal, navigate to the `backend` folder, install dependencies, and run start:

```bash
cd backend
npm install
npm run dev # Runs server using Nodemon
# OR
npm start   # Runs server normally using Node
```

### 2. View the UI
The server serves the static frontend assets directly. Once the server is running, open your web browser and go to:
- **Web Portal**: [http://localhost:5000](http://localhost:5000)

---

## 📱 User Authentication Workflow

### Step 1: Telegram Bot Registration
1. **User B** opens the Telegram Bot and clicks **START** (or sends `/start`).
2. The bot responds:
   ```
   👋 Welcome to Network OTP Login.
   Please enter your mobile number.
   ```
3. User B replies with their mobile number (e.g. `9390639470`).
4. The bot registers the mapping in the MongoDB `users` collection:
   ```json
   {
     "mobile": "9390639470",
     "chatId": "8821469266",
     "createdAt": "2026-08-04T04:00:00.000Z"
   }
   ```
5. The bot replies to confirm:
   ```
   ✅ Registration Successful.
   Your Telegram account has been linked successfully.
   ```

### Step 2: Requesting OTP
1. **User A** goes to the web portal (`http://localhost:5000`).
2. User A inputs the registered mobile number (`9390639470`) and clicks **Send OTP**.
3. The backend:
   - Validates that the mobile number is registered.
   - Generates a secure random 6-digit code (e.g. `845216`).
   - Stores it in MongoDB in the `otp` collection with a 5-minute expiration time.
   - Messages User B's Telegram Chat ID:
     ```
     🔐 Network OTP Login

     Your OTP is:

     845216

     Valid for 5 minutes.
     ```

### Step 3: Code Verification
1. User A gets the 6-digit code `845216` from User B.
2. User A inputs the code on the web portal and clicks **Verify OTP**.
3. The backend:
   - Compares the code against MongoDB.
   - Deletes the OTP record upon success.
   - Returns `{ success: true }`.
4. The frontend displays **"Login Successful"** and redirects to `dashboard.html`.

---

## 🔌 API Reference & Postman Guide

You can test all endpoints directly using Postman. A pre-configured collection file is available at the root of this project: `Netkode_OTP_Auth_APIs.postman_collection.json`.

### How to Use the Postman Collection:
1. Open **Postman**.
2. Click **Import** in the top left corner.
3. Drag and drop the `Netkode_OTP_Auth_APIs.postman_collection.json` file.
4. Set the environment variable `base_url` to your active server address (default is `http://localhost:5000`).

---

### Endpoints Details

#### 1. `GET /bot-status`
Retrieves the status of the Telegram Bot service, showing whether it is polling or operating in simulator mode.

- **URL:** `/bot-status`
- **Method:** `GET`
- **Headers:** None
- **Request Body:** None
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "bot": {
      "username": "NetworkOtpLogin_bot",
      "status": "Active (Polling)",
      "polling": true
    }
  }
  ```

#### 2. `POST /sendOTP`
Generates a random 6-digit OTP and sends it via Telegram Bot API to the registered chat ID associated with the phone number.

- **URL:** `/sendOTP`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "mobile": "9390639470"
  }
  ```
- **Response (200 OK - Success):**
  ```json
  {
    "success": true,
    "message": "OTP Sent successfully."
  }
  ```
- **Response (404 Not Found - Unregistered):**
  ```json
  {
    "success": false,
    "message": "Mobile number not registered. Please register on Telegram Bot first."
  }
  ```

#### 3. `POST /verifyOTP`
Validates the submitted 6-digit OTP for the specified mobile phone number.

- **URL:** `/verifyOTP`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "mobile": "9390639470",
    "otp": "845216"
  }
  ```
- **Response (200 OK - Verification Success):**
  ```json
  {
    "success": true
  }
  ```
- **Response (400 Bad Request - Expired or Invalid):**
  ```json
  {
    "success": false,
    "message": "Invalid OTP"
  }
  ```

#### 4. `POST /subscribe-plan`
Initiates a billing/plan request and sends a payment link with details directly to the user's Telegram Chat ID.

- **URL:** `/subscribe-plan`
- **Method:** `POST`
- **Headers:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "mobile": "9390639470",
    "planName": "Silver Ultra",
    "price": "₹499"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Plan subscription details sent to your Telegram Bot!"
  }
  ```

