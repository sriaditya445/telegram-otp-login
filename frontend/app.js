// Global application state
const state = {
  mobile: '',
  timerInterval: null,
  timerDuration: 5 * 60, // 5 minutes in seconds
  timerRemaining: 0,
  botUsername: 'NetworkOtpLogin_bot'
};

// DOM elements
const elements = {
  toastContainer: document.getElementById('toast-container'),
  requestView: document.getElementById('step-request'),
  verifyView: document.getElementById('step-verify'),
  requestForm: document.getElementById('request-form'),
  verifyForm: document.getElementById('verify-form'),
  mobileInput: document.getElementById('mobile-number'),
  targetMobileSpan: document.getElementById('target-mobile'),
  otpInputsContainer: document.getElementById('otp-inputs'),
  otpBoxes: document.querySelectorAll('.otp-box'),
  btnSendOtp: document.getElementById('btn-send-otp'),
  btnVerifyOtp: document.getElementById('btn-verify-otp'),
  btnResendOtp: document.getElementById('btn-resend-otp'),
  btnBackToMobile: document.getElementById('btn-back-to-mobile'),
  countdownDisplay: document.getElementById('countdown'),
  botLink: document.getElementById('bot-link'),
  botLinkAlert: document.getElementById('bot-link-alert'),
  registrationBanner: document.getElementById('registration-alert-banner')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  fetchBotStatus();
});

// Setup event handlers
function setupEventListeners() {
  // Mobile form submission
  elements.requestForm.addEventListener('submit', handleSendOTP);

  // Clear registration error on input change
  elements.mobileInput.addEventListener('input', () => {
    if (elements.registrationBanner) {
      elements.registrationBanner.classList.remove('error-visible');
    }
  });

  // OTP form submission
  elements.verifyForm.addEventListener('submit', handleVerifyOTP);

  // Back button event
  elements.btnBackToMobile.addEventListener('click', () => {
    switchView('request');
  });

  // Resend OTP button event
  elements.btnResendOtp.addEventListener('click', handleResendOTP);

  // Setup OTP inputs auto-tabbing and paste events
  setupOtpInputTabbing();
}

// Toast notification helper
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = '';
  if (type === 'success') {
    icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 5 12"/></svg>';
  } else if (type === 'error') {
    icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  } else {
    icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-blue)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
  }

  toast.innerHTML = `${icon}<span>${message}</span>`;
  elements.toastContainer.appendChild(toast);

  // Auto-remove toast after 3.5s
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Fetch Telegram Bot Status to display correct username link
async function fetchBotStatus() {
  try {
    const res = await fetch('/bot-status');
    const data = await res.json();

    if (data.success && data.bot) {
      state.botUsername = data.bot.username;
      elements.botLink.innerText = `@${state.botUsername}`;
      elements.botLink.href = `https://t.me/${state.botUsername}`;
      if (elements.botLinkAlert) {
        elements.botLinkAlert.innerText = `@${state.botUsername}`;
        elements.botLinkAlert.href = `https://t.me/${state.botUsername}`;
      }
      if (data.bot.polling) {
        console.log(`🤖 Connected to active Telegram Bot: @${state.botUsername}`);
      } else {
        console.log('🤖 Bot operating in Simulator Mode (No token). Check server logs for codes.');
      }
    }
  } catch (err) {
    console.warn('Could not fetch bot status, using fallback:', err.message);
  }
}

// Switch screens
function switchView(view) {
  if (view === 'request') {
    elements.verifyView.style.display = 'none';
    elements.requestView.style.display = 'block';
    elements.verifyView.classList.remove('active');
    elements.requestView.classList.add('active');
    elements.mobileInput.focus();
    clearInterval(state.timerInterval);
    if (elements.registrationBanner) {
      elements.registrationBanner.classList.remove('error-visible');
    }
  } else if (view === 'verify') {
    elements.requestView.style.display = 'none';
    elements.verifyView.style.display = 'block';
    elements.requestView.classList.remove('active');
    elements.verifyView.classList.add('active');
    elements.targetMobileSpan.innerText = '+' + state.mobile;
    
    // Clear and focus first OTP box
    elements.otpBoxes.forEach(box => box.value = '');
    setTimeout(() => elements.otpBoxes[0].focus(), 100);
    
    startTimer();
  }
}

// API Call: Send OTP
async function handleSendOTP(event) {
  if (event) event.preventDefault();

  const mobile = elements.mobileInput.value.replace(/\D/g, '');
  if (!mobile || mobile.length < 10) {
    showToast('Please enter a valid mobile number.', 'error');
    return;
  }

  state.mobile = mobile;
  setLoadingState('send', true);

  if (elements.registrationBanner) {
    elements.registrationBanner.classList.remove('error-visible');
  }

  try {
    const response = await fetch('/sendOTP', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile })
    });

    const data = await response.json();

    if (data.success) {
      showToast('OTP code sent successfully to Telegram!', 'success');
      switchView('verify');
    } else {
      showToast(data.message || 'Failed to send OTP.', 'error');
      if (response.status === 404 && elements.registrationBanner) {
        elements.registrationBanner.classList.add('error-visible');
        elements.registrationBanner.classList.add('highlight-shake');
        setTimeout(() => {
          elements.registrationBanner.classList.remove('highlight-shake');
        }, 1500);
      }
    }
  } catch (err) {
    console.error('Send OTP Error:', err);
    showToast('Network error. Check server logs or try again.', 'error');
  } finally {
    setLoadingState('send', false);
  }
}

// API Call: Resend OTP
async function handleResendOTP() {
  if (elements.btnResendOtp.hasAttribute('disabled')) return;
  
  setLoadingState('resend', true);
  try {
    const response = await fetch('/sendOTP', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mobile: state.mobile })
    });

    const data = await response.json();

    if (data.success) {
      showToast('New OTP code sent to Telegram!', 'success');
      startTimer();
    } else {
      showToast(data.message || 'Failed to resend OTP.', 'error');
    }
  } catch (err) {
    console.error('Resend OTP Error:', err);
    showToast('Network error while resending OTP.', 'error');
  } finally {
    setLoadingState('resend', false);
  }
}

// API Call: Verify OTP
async function handleVerifyOTP(event) {
  if (event) event.preventDefault();

  let otp = '';
  elements.otpBoxes.forEach(box => {
    otp += box.value;
  });

  if (otp.length !== 6) {
    showToast('Please enter the complete 6-digit OTP code.', 'error');
    return;
  }

  setLoadingState('verify', true);

  try {
    const response = await fetch('/verifyOTP', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobile: state.mobile,
        otp: otp
      })
    });

    const data = await response.json();

    if (response.ok && data.success) {
      showToast('Login successful!', 'success');
      // Store session state in local storage
      localStorage.setItem('loggedInUser', JSON.stringify({ 
        mobile: state.mobile,
        loginTime: Date.now()
      }));
      
      // Redirect to dashboard
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 1000);
    } else {
      showToast(data.message || 'Invalid OTP', 'error');
    }
  } catch (err) {
    console.error('Verify OTP Error:', err);
    showToast('Network error. Check server logs or try again.', 'error');
  } finally {
    setLoadingState('verify', false);
  }
}

// Manage UI Spinner Loading States
function setLoadingState(action, isLoading) {
  if (action === 'send') {
    if (isLoading) {
      elements.btnSendOtp.disabled = true;
      elements.btnSendOtp.querySelector('span').innerText = 'Sending...';
      elements.btnSendOtp.querySelector('svg').outerHTML = '<div class="spinner"></div>';
    } else {
      elements.btnSendOtp.disabled = false;
      elements.btnSendOtp.querySelector('span').innerText = 'Send OTP';
      elements.btnSendOtp.innerHTML = `<span>Send OTP</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`;
    }
  } else if (action === 'verify') {
    if (isLoading) {
      elements.btnVerifyOtp.disabled = true;
      elements.btnVerifyOtp.querySelector('span').innerText = 'Verifying...';
      elements.btnVerifyOtp.querySelector('svg').outerHTML = '<div class="spinner"></div>';
    } else {
      elements.btnVerifyOtp.disabled = false;
      elements.btnVerifyOtp.querySelector('span').innerText = 'Verify OTP';
      elements.btnVerifyOtp.innerHTML = `<span>Verify OTP</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>`;
    }
  } else if (action === 'resend') {
    if (isLoading) {
      elements.btnResendOtp.disabled = true;
      elements.btnResendOtp.innerText = 'Resending...';
    }
  }
}

// Manage Countdown Timer (5 Minutes)
function startTimer() {
  clearInterval(state.timerInterval);
  state.timerRemaining = state.timerDuration;
  elements.btnResendOtp.disabled = true;

  updateTimerDisplay();

  state.timerInterval = setInterval(() => {
    state.timerRemaining--;
    updateTimerDisplay();

    if (state.timerRemaining <= 0) {
      clearInterval(state.timerInterval);
      elements.btnResendOtp.disabled = false;
      elements.countdownDisplay.innerText = '00:00';
      showToast('OTP code has expired. You can now request a new one.', 'info');
    }
  }, 1000);
}

function updateTimerDisplay() {
  const minutes = Math.floor(state.timerRemaining / 60);
  const seconds = state.timerRemaining % 60;
  
  const mStr = String(minutes).padStart(2, '0');
  const sStr = String(seconds).padStart(2, '0');
  
  elements.countdownDisplay.innerText = `${mStr}:${sStr}`;
}

// Setup Smart OTP Digit Box Input handling
function setupOtpInputTabbing() {
  elements.otpBoxes.forEach((box, index) => {
    // Listen for input to move forward
    box.addEventListener('input', (e) => {
      const value = e.target.value;
      if (value.length > 0) {
        // Enforce digits only
        e.target.value = value.charAt(0).replace(/\D/g, '');
        
        // Auto-tab forward if we are not at the last digit box
        if (index < elements.otpBoxes.length - 1 && e.target.value !== '') {
          elements.otpBoxes[index + 1].focus();
        }
      }
    });

    // Listen for keys like Backspace to move backward
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace') {
        if (box.value === '') {
          // If empty, clear previous box and focus it
          if (index > 0) {
            elements.otpBoxes[index - 1].value = '';
            elements.otpBoxes[index - 1].focus();
          }
        } else {
          // If not empty, just clear the current box
          box.value = '';
        }
        e.preventDefault();
      }
    });

    // Handle pasting entire 6-digit OTP code into any box
    box.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasteData = (e.clipboardData || window.clipboardData).getData('text');
      const cleanData = pasteData.replace(/\D/g, '').substring(0, 6);
      
      if (cleanData.length > 0) {
        // Distribute digits across inputs
        for (let i = 0; i < cleanData.length; i++) {
          if (elements.otpBoxes[i]) {
            elements.otpBoxes[i].value = cleanData.charAt(i);
          }
        }
        
        // Focus the last input box or the box corresponding to the pasted length
        const targetFocusIndex = Math.min(cleanData.length, elements.otpBoxes.length - 1);
        elements.otpBoxes[targetFocusIndex].focus();
      }
    });
  });
}
