// DOM Elements
const currentIntakeEl = document.getElementById('current-intake');
const dailyGoalEl = document.getElementById('daily-goal');
const progressFillEl = document.getElementById('progress-fill');
const streakCountEl = document.getElementById('streak-count');
const todayLogsEl = document.getElementById('today-logs');
const waterBtns = document.querySelectorAll('.water-btn');
const customBtn = document.getElementById('custom-btn');
const settingsBtn = document.getElementById('settings-btn');

// Default settings
let settings = {
  dailyGoal: 2000, // in ml
  measurementUnit: 'ml',
  reminderInterval: 60, // in minutes
  startTime: '09:00', // default start time
  endTime: '18:00', // default end time
  soundNotificationsEnabled: true,
  lastResetDate: new Date().toDateString()
};

// Water log data
let waterLogs = [];

// Initialize the popup
document.addEventListener('DOMContentLoaded', async function() {
  // Load settings and water logs from storage
  await loadFromStorage();
  
  // Update UI
  updateUI();
  
  // Add event listeners
  waterBtns.forEach(btn => {
    btn.addEventListener('click', handleWaterIntake);
  });
  
  customBtn.addEventListener('click', handleCustomIntake);
  settingsBtn.addEventListener('click', openSettings);
});

// Handle water intake buttons
function handleWaterIntake(e) {
  const amount = parseInt(e.target.dataset.amount);
  addWaterIntake(amount);
}

// Handle custom water intake
function handleCustomIntake() {
  const amount = prompt('Enter amount of water in ml:');
  if (amount && !isNaN(amount) && amount > 0) {
    addWaterIntake(parseInt(amount));
  }
}

// Add water intake
function addWaterIntake(amount) {
  const today = new Date().toDateString();
  
  // Reset logs if it's a new day
  if (settings.lastResetDate !== today) {
    resetDailyLogs();
    settings.lastResetDate = today;
  }
  
  // Add new log
  const newLog = {
    timestamp: new Date().toISOString(),
    amount: amount
  };
  
  waterLogs.push(newLog);
  
  // Update storage
  saveToStorage();
  
  // Update UI
  updateUI();
  
  // Play sound if enabled
  if (settings.soundNotificationsEnabled) {
    playSoundNotification();
  }
  
  // Show confirmation with more details
  const todayIntake = waterLogs
    .filter(log => new Date(log.timestamp).toDateString() === today)
    .reduce((total, log) => total + log.amount, 0);
    
  const remaining = Math.max(0, settings.dailyGoal - todayIntake);
  const percentage = Math.round((todayIntake / settings.dailyGoal) * 100);
  
  if (todayIntake >= settings.dailyGoal) {
    showNotification(`Added ${amount}ml! 🎉\nYou've exceeded your goal by ${todayIntake - settings.dailyGoal}ml!`);
  } else {
    showNotification(`Added ${amount}ml! 💧\n${todayIntake}ml today (${percentage}%)\n${remaining}ml to reach your goal`);
  }
}

// Reset daily logs
function resetDailyLogs() {
  waterLogs = [];
}

// Update UI elements
function updateUI() {
  // Calculate today's total intake
  const today = new Date().toDateString();
  const todayIntake = waterLogs
    .filter(log => new Date(log.timestamp).toDateString() === today)
    .reduce((total, log) => total + log.amount, 0);
  
  // Update intake display
  currentIntakeEl.textContent = todayIntake;
  dailyGoalEl.textContent = settings.dailyGoal;
  
  // Update progress bar
  const progressPercentage = Math.min(100, (todayIntake / settings.dailyGoal) * 100);
  progressFillEl.style.width = `${progressPercentage}%`;
  
  // Update stats
  todayLogsEl.textContent = waterLogs.filter(log => new Date(log.timestamp).toDateString() === today).length;
  
  // Calculate streak
  const streak = calculateStreak();
  streakCountEl.textContent = streak;
}

// Calculate streak count
function calculateStreak() {
  if (waterLogs.length === 0) return 0;
  
  // Sort logs by date
  const sortedLogs = [...waterLogs].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  
  // Get unique dates with water intake
  const datesWithIntake = [...new Set(sortedLogs.map(log => new Date(log.timestamp).toDateString()))];
  
  // Count consecutive days
  let streak = 1;
  let currentDate = new Date(datesWithIntake[datesWithIntake.length - 1]);
  
  for (let i = datesWithIntake.length - 2; i >= 0; i--) {
    const prevDate = new Date(datesWithIntake[i]);
    const nextDate = new Date(currentDate);
    nextDate.setDate(nextDate.getDate() - 1);
    
    // Check if dates are consecutive
    if (prevDate.toDateString() === nextDate.toDateString()) {
      streak++;
      currentDate = prevDate;
    } else {
      break;
    }
  }
  
  return streak;
}

// Show notification
function showNotification(message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'HydroReminder 💧',
    message: message,
    priority: 1
  }, function(notificationId) {
    console.log('Notification shown with ID:', notificationId);
    
    // Auto-clear notification after 3 seconds
    setTimeout(() => {
      chrome.notifications.clear(notificationId);
    }, 3000);
  });
  
  // Also show a visual feedback in the popup
  showVisualFeedback(message);
}

// Show visual feedback in the popup
function showVisualFeedback(message) {
  // Create feedback element
  const feedback = document.createElement('div');
  feedback.textContent = message;
  feedback.style.position = 'fixed';
  feedback.style.top = '50%';
  feedback.style.left = '50%';
  feedback.style.transform = 'translate(-50%, -50%)';
  feedback.style.backgroundColor = 'rgba(74, 144, 226, 0.9)';
  feedback.style.color = 'white';
  feedback.style.padding = '20px';
  feedback.style.borderRadius = '8px';
  feedback.style.boxShadow = '0 4px 20px rgba(0,0,0,0.3)';
  feedback.style.zIndex = '1000';
  feedback.style.textAlign = 'center';
  feedback.style.fontWeight = '500';
  feedback.style.maxWidth = '80%';
  
  document.body.appendChild(feedback);
  
  // Remove after 2 seconds with fade out effect
  setTimeout(() => {
    feedback.style.transition = 'opacity 0.5s';
    feedback.style.opacity = '0';
    setTimeout(() => {
      if (feedback.parentNode) {
        feedback.parentNode.removeChild(feedback);
      }
    }, 500);
  }, 2000);
}

// Open settings
function openSettings() {
  chrome.runtime.openOptionsPage();
}

// Play sound notification
function playSoundNotification() {
  if (!settings.soundNotificationsEnabled) return;
  
  try {
    // Send message to background script to play sound
    chrome.runtime.sendMessage({
      action: 'playSound'
    }, function(response) {
      if (!(response && response.status === 'success')) {
        console.log('Failed to play sound through background script');
      }
    });
  } catch (error) {
    console.log('Failed to send play sound message:', error);
  }
}

// Load data from Chrome storage
async function loadFromStorage() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['settings', 'waterLogs'], function(result) {
      if (result.settings) {
        settings = {...settings, ...result.settings};
        // Ensure time settings have default values
        if (settings.startTime === undefined) settings.startTime = '09:00';
        if (settings.endTime === undefined) settings.endTime = '18:00';
        // Ensure sound notifications setting has a default value
        if (settings.soundNotificationsEnabled === undefined) settings.soundNotificationsEnabled = true;
      }
      
      if (result.waterLogs) {
        waterLogs = result.waterLogs;
      }
      
      resolve();
    });
  });
}

// Save data to Chrome storage
function saveToStorage() {
  chrome.storage.local.set({
    settings: settings,
    waterLogs: waterLogs
  }, function() {
    console.log('Data saved to storage');
  });
}