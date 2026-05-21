# XM Timesheet Auto-Fill Extension

Chrome extension that auto-fills your XM timesheet from the Personal Daily Tracker.

## Install (Developer Mode)

1. Open Chrome → `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select this folder: `xm-autofill-extension/`
5. Extension icon appears in toolbar

## Usage

### Step 1: Send data from Tracker
1. Open your Daily Tracker
2. Go to **XM Codes Summary** tab
3. Click **⚡ Send to Extension**
4. Confirm toast: "X charge codes sent to XM extension!"

### Step 2: Auto-fill XM
1. Open XM timesheet (`xm10.inforcloudsuite.com`)
2. Make sure charge codes are already added to your timesheet
3. Click the extension icon in toolbar
4. Click **⚡ Auto-Fill XM Timesheet**
5. Hours are filled automatically!

## How it works

- Tracker stores your weekly hours per charge code + subtask
- Extension reads the stored data
- Content script finds matching rows in XM by charge code name
- Sets input values and triggers change events so XM registers the values
- You still need to click **Save** in XM

## Matching Logic

The extension matches rows by looking for:
- Charge code name (e.g., `CLOUD_Corp_HC_HCM_PS_Sustain`)
- Sub-task/Activity name (e.g., `Test Automation`)

Both must be present in the XM row for a match.

## Troubleshooting

- **"Could not reach XM page"** → Refresh the XM page and try again
- **Some rows not filled** → Check that charge code names match exactly between tracker and XM
- **Values not saving in XM** → Click into a filled field and press Tab, then Save

## Files

```
xm-autofill-extension/
├── manifest.json   # Extension config
├── popup.html      # Extension popup UI
├── popup.js        # Popup logic
├── content.js      # Injected into XM page
├── icon.png        # Extension icon
└── README.md       # This file
```
