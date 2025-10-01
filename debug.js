// Debug script for HydroReminder extension

// Function to check current alarms
function checkAlarms() {
  chrome.alarms.getAll(function(alarms) {
    console.log("Current alarms:", alarms);
  });
}

// Function to check storage
function checkStorage() {
  chrome.storage.local.get(['settings', 'waterLogs'], function(result) {
    console.log("Current storage:", result);
  });
}

// Function to test creating an alarm
function testCreateAlarm() {
  console.log("Creating test alarm...");
  chrome.alarms.create('debugAlarm', {
    delayInMinutes: 1
  });
  console.log("Test alarm created");
}

// Function to clear all alarms
function clearAllAlarms() {
  console.log("Clearing all alarms...");
  chrome.alarms.clearAll(function(wasCleared) {
    console.log("Alarms cleared:", wasCleared);
  });
}

// Function to reset and reinitialize
function resetAndInitialize() {
  console.log("Resetting and reinitializing...");
  
  // Clear all alarms
  clearAllAlarms();
  
  // Re-create reminder alarm
  setTimeout(function() {
    chrome.runtime.sendMessage({
      action: 'updateSettings',
      settings: {
        dailyGoal: 2000,
        measurementUnit: 'ml',
        reminderInterval: 5, // 5 minutes for testing
        startTime: '00:00',
        endTime: '23:59',
        notificationsEnabled: true,
        soundNotificationsEnabled: true
      }
    }, function(response) {
      console.log("Settings update response:", response);
    });
  }, 1000);
}

// Export functions for debugging
window.debug = {
  checkAlarms: checkAlarms,
  checkStorage: checkStorage,
  testCreateAlarm: testCreateAlarm,
  clearAllAlarms: clearAllAlarms,
  resetAndInitialize: resetAndInitialize
};

console.log("HydroReminder debug tools loaded. Use window.debug to access functions.");
console.log("Available functions:");
console.log("- debug.checkAlarms()");
console.log("- debug.checkStorage()");
console.log("- debug.testCreateAlarm()");
console.log("- debug.clearAllAlarms()");
console.log("- debug.resetAndInitialize()");