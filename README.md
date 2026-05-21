# Daily Tasks Tracker

A simple web-based daily tasks tracker that replicates Excel functionality for tracking work hours and XM codes.

## Files Structure

```
personalDailyTracker/
├── index.html          # Main HTML structure
├── styles.css          # All styling and layout
├── script.js           # JavaScript functionality
├── README.md           # This file
└── daily tracker sample.xlsx  # Original Excel reference
```

## Features

### Calendar View
- Track daily tasks with time entries
- 5-day work week (Monday-Friday)
- Auto-calculation of daily totals

### XM Codes Summary
- Track XM codes (CLOUD_Corp_HC_HCM_PS_*)
- Subtask categorization
- Hours allocation per day (0.25 increments)
- Automatic totals calculation

### Data Management
- Auto-save every 30 seconds to localStorage
- Manual save on page close
- Week date picker

## Usage

1. Open `index.html` in any modern web browser
2. Set your week start date
3. Use Calendar tab for daily task tracking
4. Use Summary tab for XM code hour allocation
5. Data automatically saves to browser storage

## Customization

- **CSS**: Modify `styles.css` for styling changes
- **JavaScript**: Edit `script.js` for functionality updates
- **HTML**: Update `index.html` for structure changes

## Browser Compatibility

Works with all modern browsers (Chrome, Firefox, Safari, Edge)
No server required - runs entirely in browser.
