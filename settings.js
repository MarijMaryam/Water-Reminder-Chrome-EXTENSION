// DOM Elements
const settingsForm = document.getElementById('settings-form');
const dailyGoalInput = document.getElementById('daily-goal');
const reminderIntervalSelect = document.getElementById('reminder-interval');
const startTimeInput = document.getElementById('start-time');
const endTimeInput = document.getElementById('end-time');
const measurementUnitSelect = document.getElementById('measurement-unit');
const notificationsEnabledCheckbox = document.getElementById('notifications-enabled');
const soundNotificationsEnabledCheckbox = document.getElementById('sound-notifications-enabled');
const viewHistoryButton = document.getElementById('view-history');
const resetDataBtn = document.getElementById('reset-data');
const saveSettingsBtn = document.getElementById('save-settings');

// Default settings
let settings = {
  dailyGoal: 2000,
  measurementUnit: 'ml',
  reminderInterval: 60,
  startTime: '09:00',
  endTime: '18:00',
  notificationsEnabled: true,
  soundNotificationsEnabled: true
};

// Initialize the settings page
document.addEventListener('DOMContentLoaded', async function() {
  console.log('Settings page loaded');
  
  // Load settings from storage
  await loadSettings();
  
  // Update form with current settings
  updateForm();
  
  // Add event listeners
  settingsForm.addEventListener('submit', saveSettings);
  viewHistoryButton.addEventListener('click', viewHistory);
  resetDataBtn.addEventListener('click', resetAllData);
});

// Update form with current settings
function updateForm() {
  console.log('Updating form with settings:', settings);
  dailyGoalInput.value = settings.dailyGoal;
  reminderIntervalSelect.value = settings.reminderInterval;
  startTimeInput.value = settings.startTime || '09:00';
  endTimeInput.value = settings.endTime || '18:00';
  measurementUnitSelect.value = settings.measurementUnit;
  notificationsEnabledCheckbox.checked = settings.notificationsEnabled;
  soundNotificationsEnabledCheckbox.checked = settings.soundNotificationsEnabled !== undefined ? settings.soundNotificationsEnabled : true;
}

// Load settings from storage
async function loadSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['settings'], function(result) {
      console.log('Loaded settings from storage:', result);
      if (result.settings) {
        settings = {...settings, ...result.settings};
        console.log('Settings updated:', settings);
        // Ensure time settings have default values
        if (settings.startTime === undefined) settings.startTime = '09:00';
        if (settings.endTime === undefined) settings.endTime = '18:00';
        // Ensure sound notifications setting has a default value
        if (settings.soundNotificationsEnabled === undefined) settings.soundNotificationsEnabled = true;
      }
      resolve();
    });
  });
}

// Save settings
async function saveSettings(e) {
  e.preventDefault();
  console.log('Saving settings');
  
  // Validate time inputs
  if (startTimeInput.value >= endTimeInput.value) {
    showNotification('Error: Start time must be before end time!');
    return;
  }
  
  // Validate daily goal
  const dailyGoal = parseInt(dailyGoalInput.value);
  if (isNaN(dailyGoal) || dailyGoal < 500 || dailyGoal > 5000) {
    showNotification('Error: Daily goal must be between 500ml and 5000ml!');
    return;
  }
  
  // Validate reminder interval (allow 0-180 minutes, including 5 and 10)
  const reminderInterval = parseInt(reminderIntervalSelect.value);
  if (reminderInterval < 0 || reminderInterval > 180) {
    showNotification('Error: Invalid reminder interval!');
    return;
  }
  
  // Update settings object
  settings = {
    dailyGoal: dailyGoal,
    measurementUnit: measurementUnitSelect.value,
    reminderInterval: reminderInterval,
    startTime: startTimeInput.value,
    endTime: endTimeInput.value,
    notificationsEnabled: notificationsEnabledCheckbox.checked,
    soundNotificationsEnabled: soundNotificationsEnabledCheckbox.checked
  };
  
  console.log('New settings:', settings);
  
  // Save to storage
  try {
    await chrome.storage.local.set({settings: settings});
    console.log('Settings saved to storage');
    
    // Send message to background script to update alarm
    chrome.runtime.sendMessage({
      action: 'updateSettings',
      settings: settings
    }, function(response) {
      console.log('Background script response:', response);
      if (response && response.status === 'success') {
        showNotification('Settings saved successfully!');
      } else {
        showNotification('Settings saved, but alarm update failed.');
      }
    });
  } catch (error) {
    console.error('Error saving settings:', error);
    showNotification('Error saving settings!');
  }
}

// View water history
function viewHistory() {
  console.log('Navigating to history page');
  window.location.href = 'history.html';
}

// Reset all data
function resetAllData() {
  if (confirm('Are you sure you want to reset all data? This cannot be undone.')) {
    console.log('Resetting all data');
    chrome.storage.local.clear(function() {
      // Reset to default settings
      settings = {
        dailyGoal: 2000,
        measurementUnit: 'ml',
        reminderInterval: 60,
        startTime: '09:00',
        endTime: '18:00',
        notificationsEnabled: true,
        soundNotificationsEnabled: true,
        lastResetDate: new Date().toDateString()
      };
      
      // Save default settings
      chrome.storage.local.set({settings: settings}, function() {
        // Update form
        updateForm();
        showNotification('All data has been reset!');
      });
      
      // Also reset water logs
      chrome.storage.local.set({waterLogs: []}, function() {
        console.log('Water logs cleared');
      });
    });
  }
}

// Show notification
function showNotification(message) {
  console.log('Showing notification:', message);
  
  // Remove any existing notifications
  const existingNotifications = document.querySelectorAll('.settings-notification');
  existingNotifications.forEach(el => el.remove());
  
  // Create a notification element
  const notification = document.createElement('div');
  notification.className = 'settings-notification';
  notification.textContent = message;
  notification.style.position = 'fixed';
  notification.style.bottom = '20px';
  notification.style.right = '20px';
  notification.style.backgroundColor = message.includes('Error') ? '#e74c3c' : '#4a90e2';
  notification.style.color = 'white';
  notification.style.padding = '15px 25px';
  notification.style.borderRadius = '8px';
  notification.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
  notification.style.zIndex = '1000';
  notification.style.fontWeight = '500';
  notification.style.fontSize = '14px';
  notification.style.maxWidth = '300px';
  
  document.body.appendChild(notification);
  
  // Remove after 3 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification);
    }
  }, 3000);
}