/**
 * Updated Storage Functions for IndexedDB
 * Drop-in replacement for existing localStorage functions
 */

// Global flag to track initialization
let isDBReady = false;
let isLoadingFromDB = false; // NEW: Prevent saves during data load

/**
 * Initialize database on page load
 */
async function initializeStorage() {
    showLoadingOverlay('Initializing storage...');
    try {
        await trackerDB.init();
        const migrationResult = await migrateToIndexedDB();
        
        if (migrationResult.success) {
            isDBReady = true;
            console.log('✅ Storage initialized');
            
            if (migrationResult.migrated) {
                showToast(`✅ Migrated ${migrationResult.weeksCount} weeks to IndexedDB`, 'success');
            }
        }
        
        hideLoadingOverlay();
        return true;
    } catch (error) {
        console.error('❌ Storage initialization failed:', error);
        console.log('⚠️ Falling back to localStorage');
        hideLoadingOverlay();
        return false;
    }
}

/**
 * Save data (replaces existing saveData function)
 */
async function saveData() {
    if (isInitializing || window.isLoadingData || isLoadingFromDB) {
        console.log('⏸️ SKIPPING save during initialization or loading');
        return;
    }
    
    const sprint = document.getElementById('sprintDropdown')?.value;
    const week = document.getElementById('weekStart')?.value;
    
    if (!sprint || !week) {
        console.log('⏸️ SKIPPING save - missing sprint or week');
        return;
    }
    
    try {
        // Load current data
        let data;
        if (isDBReady) {
            data = await trackerDB.loadAll() || getDefaultData();
        } else {
            // Fallback to localStorage
            data = JSON.parse(localStorage.getItem('trackerDataBackup') || JSON.stringify(getDefaultData()));
        }
        
        const key = `${sprint}_${week}`;
        data.lastSelected = { sprint, week };
        
        // Collect RTO days
        const rtoDays = [];
        ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].forEach(day => {
            const checkbox = document.getElementById(`rto-${day}`);
            if (checkbox?.checked) rtoDays.push(day);
        });
        
        // Collect RTO confirmations
        const rtoConfirmed = {};
        ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].forEach(day => {
            const dayHeader = document.getElementById(`${day}Header`);
            if (dayHeader?.classList.contains('rto-confirmed')) {
                rtoConfirmed[day] = true;
            }
        });
        
        // Collect activities per day
        const activities = {};
        ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'].forEach(day => {
            const container = document.getElementById(`${day}Activities`);
            const dayActivities = [];
            if (container) {
                container.querySelectorAll('.activity-row').forEach(row => {
                    const name = row.querySelector('.activity-input')?.value || '';
                    const startTime = row.querySelector('.start-time')?.value || '';
                    const endTime = row.querySelector('.end-time')?.value || '';
                    const cancelled = row.classList.contains('cancelled');
                    if (name || startTime || endTime) {
                        const activityData = { name, startTime, endTime, cancelled };
                        dayActivities.push(activityData);
                        // Activity collected silently
                    }
                });
            }
            activities[day] = dayActivities;
        });
        
        // Collect todos data
        const todos = collectTodosData();
        
        // Update data
        const newData = { rtoDays, rtoConfirmed, activities, todos, timestamp: Date.now() };
        data.weeklyData[key] = newData;
        data.metadata.lastUpdated = new Date().toISOString();
        
        // Save wellness leave data at top level
        const wellnessData = localStorage.getItem('wellnessLeaves');
        if (wellnessData) {
            data.wellnessLeaves = JSON.parse(wellnessData);
        }
        
        // Save to IndexedDB
        if (isDBReady) {
            await trackerDB.saveAll(data);
            console.log('💾 SAVED to IndexedDB:', key);
        }
        
        // Always save to localStorage as backup
        localStorage.setItem('trackerDataBackup', JSON.stringify(data));
        console.log('💾 Backup saved to localStorage');
        
    } catch (error) {
        console.error('❌ Save failed:', error);
        // Fallback to localStorage only
        console.log('⚠️ Using localStorage fallback');
    }
}

/**
 * Load data (replaces existing loadDataFile function)
 */
async function loadDataFile() {
    try {
        // Try IndexedDB first
        if (isDBReady) {
            const data = await trackerDB.loadAll();
            if (data) {
                console.log('📥 Loaded from IndexedDB');
                // Restore wellness leaves to localStorage for quick access
                if (data.wellnessLeaves) {
                    localStorage.setItem('wellnessLeaves', JSON.stringify(data.wellnessLeaves));
                }
                return data;
            }
        }
        
        // Fallback to localStorage
        const localData = localStorage.getItem('trackerDataBackup');
        if (localData) {
            console.log('📥 Loaded from localStorage backup');
            const parsed = JSON.parse(localData);
            if (parsed.wellnessLeaves) {
                localStorage.setItem('wellnessLeaves', JSON.stringify(parsed.wellnessLeaves));
            }
            return parsed;
        }
        
        // Return default structure
        console.log('📥 Initialized with default data');
        return getDefaultData();
        
    } catch (error) {
        console.error('❌ Load failed:', error);
        return getDefaultData();
    }
}

/**
 * Export to JSON (keep existing functionality)
 */
async function exportToJSON(forceDownload = false) {
    showLoadingOverlay('Exporting data...');
    try {
        let data;
        if (isDBReady) {
            data = await trackerDB.loadAll();
        } else {
            data = JSON.parse(localStorage.getItem('trackerDataBackup') || '{}');
        }
        
        if (!data || !data.metadata) {
            showToast('⚠️ No data to export', 'warning');
            return false;
        }
        
        // Update metadata
        data.metadata.lastUpdated = new Date().toISOString();
        data.metadata.exportedAt = new Date().toISOString();
        
        // Create and download file
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        console.log('💾 Data exported to JSON');
        showToast('✅ Data exported successfully', 'success');
        hideLoadingOverlay();
        return true;
        
    } catch (error) {
        console.error('❌ Export failed:', error);
        showToast('❌ Export failed', 'error');
        hideLoadingOverlay();
        return false;
    }
}

/**
 * Import from JSON
 */
async function importFromJSON(file) {
    showLoadingOverlay('Importing data...');
    try {
        const text = await file.text();
        const data = JSON.parse(text);
        
        // Validate data structure
        if (!data.metadata || !data.weeklyData) {
            throw new Error('Invalid data format');
        }
        
        // Save to IndexedDB
        if (isDBReady) {
            await trackerDB.saveAll(data);
        }
        
        // Save to localStorage backup
        localStorage.setItem('trackerDataBackup', JSON.stringify(data));
        
        console.log('📥 Data imported successfully');
        showToast('✅ Data imported successfully', 'success');
        
        // Reload page to reflect changes
        setTimeout(() => location.reload(), 1000);
        return true;
        
    } catch (error) {
        console.error('❌ Import failed:', error);
        showToast('❌ Import failed: ' + error.message, 'error');
        hideLoadingOverlay();
        return false;
    }
}

/**
 * Get default data structure
 */
function getDefaultData() {
    return {
        metadata: { 
            version: "1.0.0", 
            lastUpdated: new Date().toISOString() 
        },
        sprints: {},
        weeklyData: {},
        wellnessLeaves: [],
        lastSelected: { sprint: 'Sprint 15', week: '2026-01-12' }
    };
}

// Auto-save handled by index.html (60s interval) - removed duplicate here to prevent race conditions
