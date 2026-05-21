# Local Database Folder

This folder contains JSON-based database files for the Daily Tracker application.

## File Structure:
- `activities-YYYY-MM-DD.json` - Daily activities and week history
- `sprints-YYYY-MM-DD.json` - Sprint settings and history  
- `settings-YYYY-MM-DD.json` - Application settings and preferences
- `full-backup-YYYY-MM-DD.json` - Complete backup of all data

## Usage:
- Files are automatically downloaded here every 5 minutes
- Use "Restore from Local DB" to upload and restore any backup file
- Keep multiple dated backups for version history
- Files are human-readable JSON format

## Recovery:
1. Open any backup file to view your data
2. Use the restore function in the app to load backup files
3. Files are independent of browser storage - true persistence!
