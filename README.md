# HydroReminder Chrome Extension

A simple, privacy-focused water intake reminder extension for Chrome that helps you stay hydrated throughout the day.

## Features

- **Water Intake Tracking**: Log your water consumption with quick-add buttons
- **Smart Reminders**: Customizable reminder intervals to keep you hydrated
- **Time-Based Reminders**: Set specific hours for reminders (e.g., 9 AM to 6 PM)
- **Goal Setting**: Personalized daily water intake goals
- **Streak Tracking**: See your consecutive days of meeting hydration goals
- **Simple Dashboard**: Clean, intuitive interface showing your progress
- **Privacy Focused**: All data stored locally, no external servers

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked" and select the project folder

## Usage

1. Click the HydroReminder icon in your Chrome toolbar
2. Set your daily water goal in the settings
3. Configure reminder intervals and time range to suit your schedule
4. Log water intake using the quick-add buttons
5. Track your progress throughout the day
6. View your hydration streak to stay motivated

## Development

### Project Structure

```
water-reminder/
├── manifest.json          # Extension configuration
├── popup.html             # Main popup UI
├── popup.css              # Popup styling
├── popup.js               # Popup functionality
├── background.js          # Background service worker
├── settings.html          # Settings page
├── settings.css           # Settings styling
├── settings.js            # Settings functionality
└── icons/                 # Extension icons
```

### Technologies Used

- HTML5, CSS3, JavaScript (ES6+)
- Chrome Extension APIs:
  - Storage API (local)
  - Notifications API
  - Alarms API

## Privacy

HydroReminder stores all data locally in your browser. No personal information is collected, and no data is sent to external servers.

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.