// Default settings
let settings = {
  dailyGoal: 2000, // in ml
  measurementUnit: 'ml',
  reminderInterval: 60, // in minutes
  startTime: '09:00', // default start time
  endTime: '18:00', // default end time
  notificationsEnabled: true,
  soundNotificationsEnabled: true,
  lastResetDate: new Date().toDateString()
};

// Water log data
let waterLogs = [];

// Initialize the extension
chrome.runtime.onInstalled.addListener(async function(details) {
  console.log('HydroReminder installed/updated');
  
  // Load settings from storage
  await loadFromStorage();
  
  // Create alarm for reminders
  createReminderAlarm();
  
  // Reset logs if it's a new day
  checkAndResetDailyLogs();
});

// Check when Chrome starts up
chrome.runtime.onStartup.addListener(function() {
  console.log('HydroReminder started');
  
  // Load settings and create alarm
  loadFromStorage().then(() => {
    createReminderAlarm();
    checkAndResetDailyLogs();
  });
});

// Handle alarm events
chrome.alarms.onAlarm.addListener(function(alarm) {
  console.log('Alarm triggered:', alarm);
  if (alarm.name === 'hydrationReminder') {
    console.log('Hydration reminder alarm triggered');
    showHydrationReminder();
  }
});

// Handle messages from popup
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  console.log('Message received:', request);
  if (request.action === 'updateSettings') {
    settings = {...settings, ...request.settings};
    console.log('Settings updated:', settings);
    saveToStorage();
    createReminderAlarm(); // Recreate alarm with new interval
    sendResponse({status: 'success'});
  } else if (request.action === 'addWater') {
    addWaterIntake(request.amount);
    sendResponse({status: 'success'});
  } else if (request.action === 'getWaterData') {
    sendResponse({
      settings: settings,
      waterLogs: waterLogs
    });
  } else if (request.action === 'playSound') {
    playSoundNotification();
    sendResponse({status: 'success'});
  }
});

// Handle notification button clicks
chrome.notifications.onButtonClicked.addListener(function(notificationId, buttonIndex) {
  console.log('Notification button clicked:', notificationId, buttonIndex);
  if (buttonIndex === 0) {
    // Log water button clicked - add 250ml
    addWaterIntake(250);
    
    // Play sound if enabled
    if (settings.soundNotificationsEnabled) {
      playSoundNotification();
    }
    
    // Show confirmation notification
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Water Logged! 💧',
      message: '250ml of water has been added to your daily intake.',
      priority: 1
    }, function(notificationId) {
      // Auto-clear confirmation after 2 seconds
      setTimeout(() => {
        chrome.notifications.clear(notificationId);
      }, 2000);
    });
  } else if (buttonIndex === 1) {
    // Snooze button clicked - schedule next reminder in 30 minutes
    chrome.alarms.clear('hydrationReminder');
    
    // Show snooze confirmation
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Reminder Snoozed',
      message: 'We\'ll remind you again in 30 minutes.',
      priority: 1
    }, function(notificationId) {
      // Auto-clear confirmation after 2 seconds
      setTimeout(() => {
        chrome.notifications.clear(notificationId);
      }, 2000);
    });
    
    // Schedule next reminder in 30 minutes
    chrome.alarms.create('hydrationReminder', {
      delayInMinutes: 30
    });
  }
  // Clear the original notification
  chrome.notifications.clear(notificationId);
});

// Create reminder alarm
function createReminderAlarm() {
  console.log('Creating reminder alarm with interval:', settings.reminderInterval);
  scheduleNextReminder();
}

// Show hydration reminder notification
function showHydrationReminder() {
  console.log('Showing hydration reminder');
  if (!settings.notificationsEnabled) {
    console.log('Notifications are disabled');
    return;
  }
  
  // Play sound if enabled
  if (settings.soundNotificationsEnabled) {
    console.log('Playing sound notification');
    playSoundNotification();
  }
  
  // Check if current time is within allowed range
  const now = new Date();
  const currentTime = now.getHours() * 60 + now.getMinutes();
  
  // Set default values if not present
  const startTimeStr = settings.startTime || '09:00';
  const endTimeStr = settings.endTime || '18:00';
  
  const [startHours, startMinutes] = startTimeStr.split(':').map(Number);
  const [endHours, endMinutes] = endTimeStr.split(':').map(Number);
  
  const startTime = startHours * 60 + startMinutes;
  const endTime = endHours * 60 + endMinutes;
  
  console.log('Current time:', currentTime, 'Start time:', startTime, 'End time:', endTime);
  
  // Don't show notification if outside allowed time range
  if (currentTime < startTime || currentTime >= endTime) {
    console.log('Outside allowed time range');
    // Schedule next alarm for start time tomorrow
    const nextReminder = new Date();
    nextReminder.setHours(startHours, startMinutes, 0, 0);
    nextReminder.setDate(nextReminder.getDate() + 1);
    
    const delayInMinutes = (nextReminder.getTime() - now.getTime()) / (1000 * 60);
    
    chrome.alarms.create('hydrationReminder', {
      delayInMinutes: delayInMinutes
    });
    
    console.log(`Outside allowed time range. Next reminder scheduled for ${nextReminder.toString()}`);
    return;
  }
  
  // Calculate today's intake
  const today = new Date().toDateString();
  const todayIntake = waterLogs
    .filter(log => new Date(log.timestamp).toDateString() === today)
    .reduce((total, log) => total + log.amount, 0);
  
  const remaining = Math.max(0, settings.dailyGoal - todayIntake);
  const percentage = Math.round((todayIntake / settings.dailyGoal) * 100);
  
  // Determine if user has met their goal
  const goalMet = todayIntake >= settings.dailyGoal;
  
  // Create a more engaging message
  let title, message;
  
  if (goalMet) {
    title = 'Hydration Goal Achieved! 🎉';
    message = `Congratulations! You've reached your daily goal of ${settings.dailyGoal}ml. You're ${Math.round(todayIntake - settings.dailyGoal)}ml ahead! Keep up the great work!`;
  } else if (todayIntake === 0) {
    title = 'Time to Hydrate! 💧';
    message = `Don't forget to drink water! Your daily goal is ${settings.dailyGoal}ml. Start with a glass now!`;
  } else {
    title = 'Stay Hydrated! 💧';
    message = `You've had ${todayIntake}ml (${percentage}%) of your daily goal. ${remaining > 0 ? `Only ${remaining}ml left to reach your goal!` : 'Great job reaching your goal!'}`;
  }
  
  console.log('Creating notification:', title, message);
  
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: title,
    message: message,
    buttons: goalMet 
      ? [{ title: 'Log More Water' }, { title: 'Dismiss' }] 
      : [{ title: 'Log Water (250ml)' }, { title: 'Snooze (30 min)' }],
    priority: 1
  }, function(notificationId) {
    console.log('Notification shown with ID:', notificationId);
  });
  
  // Schedule next alarm respecting time constraints
  scheduleNextReminder();
}

// Schedule next reminder respecting time constraints
function scheduleNextReminder() {
  console.log('Scheduling next reminder');
  
  // Clear existing alarm
  chrome.alarms.clear('hydrationReminder', function(wasCleared) {
    console.log('Previous alarm cleared:', wasCleared);
  });
  
  if (settings.reminderInterval > 0) {
    console.log('Reminder interval is greater than 0:', settings.reminderInterval);
    
    // Check if current time is within allowed range
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    // Set default values if not present
    const startTimeStr = settings.startTime || '09:00';
    const endTimeStr = settings.endTime || '18:00';
    
    const [startHours, startMinutes] = startTimeStr.split(':').map(Number);
    const [endHours, endMinutes] = endTimeStr.split(':').map(Number);
    
    const startTime = startHours * 60 + startMinutes;
    const endTime = endHours * 60 + endMinutes;
    
    console.log('Time check - Current:', currentTime, 'Start:', startTime, 'End:', endTime);
    
    // If current time is outside allowed range, schedule for next start time
    if (currentTime < startTime || currentTime >= endTime) {
      console.log('Current time is outside allowed range');
      // Schedule for next start time
      const nextReminder = new Date();
      nextReminder.setHours(startHours, startMinutes, 0, 0);
      
      // If start time is earlier today, set for tomorrow
      if (currentTime >= startTime) {
        nextReminder.setDate(nextReminder.getDate() + 1);
      }
      
      const delayInMinutes = (nextReminder.getTime() - now.getTime()) / (1000 * 60);
      
      chrome.alarms.create('hydrationReminder', {
        delayInMinutes: delayInMinutes
      });
      
      console.log(`Reminder alarm set for ${nextReminder.toString()}`);
    } else {
      console.log('Current time is within allowed range, scheduling recurring alarm');
      // For all intervals >= 1 minute, we can use periodInMinutes
      // For very short intervals like 5 and 10 minutes, this works fine
      chrome.alarms.create('hydrationReminder', {
        delayInMinutes: settings.reminderInterval,
        periodInMinutes: settings.reminderInterval
      });
      
      console.log(`Reminder alarm set for every ${settings.reminderInterval} minutes`);
    }
  } else {
    console.log('Reminder interval is 0, reminders are disabled');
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
  
  console.log(`Added ${amount}ml of water`);
}

// Reset daily logs
function resetDailyLogs() {
  waterLogs = [];
}

// Check and reset daily logs if needed
function checkAndResetDailyLogs() {
  const today = new Date().toDateString();
  if (settings.lastResetDate !== today) {
    resetDailyLogs();
    settings.lastResetDate = today;
    saveToStorage();
  }
}

// Load data from Chrome storage
function loadFromStorage() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['settings', 'waterLogs'], function(result) {
      console.log('Loaded from storage:', result);
      if (result.settings) {
        settings = {...settings, ...result.settings};
        console.log('Settings loaded:', settings);
        // Ensure time settings have default values
        if (settings.startTime === undefined) settings.startTime = '09:00';
        if (settings.endTime === undefined) settings.endTime = '18:00';
        // Ensure sound notifications setting has a default value
        if (settings.soundNotificationsEnabled === undefined) settings.soundNotificationsEnabled = true;
      }
      
      if (result.waterLogs) {
        waterLogs = result.waterLogs;
        console.log('Water logs loaded:', waterLogs);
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
    console.log('Background data saved to storage');
  });
}

// Play sound notification
function playSoundNotification() {
  if (!settings.soundNotificationsEnabled) {
    console.log('Sound notifications are disabled');
    return;
  }
  
  console.log('Attempting to play sound notification');
  
  try {
    // Create an audio element and play the sound
    const audio = new Audio(chrome.runtime.getURL('sounds/water_drop.mp3'));
    audio.play().then(() => {
      console.log('Sound played successfully');
    }).catch(error => {
      console.log('Sound playback failed:', error);
    });
  } catch (error) {
    console.log('Failed to play sound notification:', error);
  }
}