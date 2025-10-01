// DOM Elements
const backButton = document.getElementById('back-button');
const historyList = document.getElementById('history-list');
const noHistoryMessage = document.getElementById('no-history-message');
const totalLogsEl = document.getElementById('total-logs');
const totalAmountEl = document.getElementById('total-amount');
const avgDailyEl = document.getElementById('avg-daily');

// Initialize the history page
document.addEventListener('DOMContentLoaded', async function() {
  // Add event listener to back button
  backButton.addEventListener('click', goToSettings);
  
  // Load and display history
  await loadAndDisplayHistory();
});

// Go back to settings
function goToSettings() {
  window.location.href = 'settings.html';
}

// Load and display water history
async function loadAndDisplayHistory() {
  try {
    // Load water logs from storage
    const result = await chrome.storage.local.get(['waterLogs', 'settings']);
    const waterLogs = result.waterLogs || [];
    const settings = result.settings || {};
    
    // Update stats
    updateStats(waterLogs, settings);
    
    // Display history
    displayHistory(waterLogs);
  } catch (error) {
    console.error('Error loading history:', error);
    showNotification('Error loading water history!');
  }
}

// Update statistics
function updateStats(waterLogs, settings) {
  // Total logs
  totalLogsEl.textContent = waterLogs.length;
  
  // Total amount consumed
  const totalAmount = waterLogs.reduce((sum, log) => sum + log.amount, 0);
  totalAmountEl.textContent = `${totalAmount} ml`;
  
  // Average daily consumption
  if (waterLogs.length > 0) {
    // Group logs by date
    const logsByDate = {};
    waterLogs.forEach(log => {
      const date = new Date(log.timestamp).toDateString();
      if (!logsByDate[date]) {
        logsByDate[date] = 0;
      }
      logsByDate[date] += log.amount;
    });
    
    // Calculate average
    const dates = Object.keys(logsByDate);
    const totalConsumption = dates.reduce((sum, date) => sum + logsByDate[date], 0);
    const avgDaily = Math.round(totalConsumption / dates.length);
    avgDailyEl.textContent = `${avgDaily} ml`;
  } else {
    avgDailyEl.textContent = '0 ml';
  }
}

// Display history
function displayHistory(waterLogs) {
  if (waterLogs.length === 0) {
    noHistoryMessage.style.display = 'block';
    return;
  }
  
  noHistoryMessage.style.display = 'none';
  
  // Sort logs by timestamp (newest first)
  const sortedLogs = [...waterLogs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  
  // Group logs by date
  const logsByDate = {};
  sortedLogs.forEach(log => {
    const date = new Date(log.timestamp).toDateString();
    if (!logsByDate[date]) {
      logsByDate[date] = [];
    }
    logsByDate[date].push(log);
  });
  
  // Clear existing content
  historyList.innerHTML = '';
  
  // Display logs grouped by date
  Object.keys(logsByDate).forEach(date => {
    const dateGroup = document.createElement('div');
    dateGroup.className = 'date-group';
    
    const dateHeader = document.createElement('div');
    dateHeader.className = 'date-header';
    dateHeader.textContent = formatDate(new Date(date));
    dateGroup.appendChild(dateHeader);
    
    logsByDate[date].forEach(log => {
      const historyItem = document.createElement('div');
      historyItem.className = 'history-item';
      
      const timeElement = document.createElement('div');
      timeElement.className = 'history-date';
      timeElement.textContent = formatTime(new Date(log.timestamp));
      
      const amountElement = document.createElement('div');
      amountElement.className = 'history-amount';
      amountElement.textContent = `${log.amount} ml`;
      
      historyItem.appendChild(timeElement);
      historyItem.appendChild(amountElement);
      dateGroup.appendChild(historyItem);
    });
    
    historyList.appendChild(dateGroup);
  });
}

// Format date as "Month Day, Year"
function formatDate(date) {
  return date.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
}

// Format time as "HH:MM AM/PM"
function formatTime(date) {
  return date.toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });
}

// Show notification
function showNotification(message) {
  // Remove any existing notifications
  const existingNotifications = document.querySelectorAll('.history-notification');
  existingNotifications.forEach(el => el.remove());
  
  // Create a notification element
  const notification = document.createElement('div');
  notification.className = 'history-notification';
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