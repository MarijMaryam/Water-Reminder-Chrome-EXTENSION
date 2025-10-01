// Test script to verify that the water reminder is working correctly

// Function to test alarm creation
function testAlarmCreation() {
  console.log("Testing alarm creation...");
  
  // Create a test alarm
  chrome.alarms.create('testAlarm', {
    delayInMinutes: 1,
    periodInMinutes: 1
  });
  
  console.log("Test alarm created");
}

// Function to test notification
function testNotification() {
  console.log("Testing notification...");
  
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'Test Notification',
    message: 'This is a test notification from HydroReminder',
    priority: 1
  }, function(notificationId) {
    console.log('Test notification shown with ID:', notificationId);
    
    // Auto-clear after 3 seconds
    setTimeout(() => {
      chrome.notifications.clear(notificationId);
    }, 3000);
  });
}

// Function to test sound
function testSound() {
  console.log("Testing sound...");
  
  try {
    const audio = new Audio(chrome.runtime.getURL('sounds/water_drop.mp3'));
    audio.play().then(() => {
      console.log("Sound played successfully");
    }).catch(error => {
      console.log("Sound playback failed:", error);
    });
  } catch (error) {
    console.log("Failed to play sound:", error);
  }
}

// Run tests
document.addEventListener('DOMContentLoaded', function() {
  console.log("Starting HydroReminder tests...");
  
  // Test alarm creation
  testAlarmCreation();
  
  // Test notification
  setTimeout(testNotification, 2000);
  
  // Test sound
  setTimeout(testSound, 4000);
  
  console.log("Tests completed. Check the console for results.");
});