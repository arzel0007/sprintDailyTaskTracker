/**
 * Migration Script: localStorage → IndexedDB
 * Safely migrates existing tracker data to IndexedDB
 */

async function migrateToIndexedDB() {
    console.log('🔄 Starting migration to IndexedDB...');
    
    try {
        // Initialize IndexedDB
        await trackerDB.init();
        
        // Check if already migrated
        const existingData = await trackerDB.loadAll();
        if (existingData && existingData.metadata) {
            console.log('✅ Data already exists in IndexedDB');
            return { success: true, alreadyMigrated: true };
        }
        
        // Load data from localStorage
        const localStorageData = localStorage.getItem('trackerDataBackup');
        
        if (!localStorageData) {
            console.log('⚠️ No localStorage data found, initializing fresh');
            const freshData = {
                metadata: { 
                    version: "1.0.0", 
                    lastUpdated: new Date().toISOString(),
                    migratedAt: new Date().toISOString()
                },
                sprints: {},
                weeklyData: {},
                lastSelected: { sprint: 'Sprint 15', week: '2026-01-12' }
            };
            await trackerDB.saveAll(freshData);
            return { success: true, fresh: true };
        }
        
        // Parse localStorage data
        const data = JSON.parse(localStorageData);
        console.log('📦 Found localStorage data:', Object.keys(data.weeklyData || {}).length, 'weeks');
        
        // Add migration metadata
        data.metadata = {
            ...data.metadata,
            migratedAt: new Date().toISOString(),
            migratedFrom: 'localStorage'
        };
        
        // Save to IndexedDB
        await trackerDB.saveAll(data);
        
        console.log('✅ Migration completed successfully');
        console.log('📊 Migrated data:', {
            weeks: Object.keys(data.weeklyData || {}).length,
            sprints: Object.keys(data.sprints || {}).length
        });
        
        // Keep localStorage as backup (don't delete)
        console.log('💾 localStorage backup retained');
        
        return { 
            success: true, 
            migrated: true,
            weeksCount: Object.keys(data.weeklyData || {}).length
        };
        
    } catch (error) {
        console.error('❌ Migration failed:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Verify migration success
 */
async function verifyMigration() {
    console.log('🔍 Verifying migration...');
    
    try {
        const indexedDBData = await trackerDB.loadAll();
        const localStorageData = JSON.parse(localStorage.getItem('trackerDataBackup') || '{}');
        
        const idbWeeks = Object.keys(indexedDBData?.weeklyData || {}).length;
        const lsWeeks = Object.keys(localStorageData?.weeklyData || {}).length;
        
        console.log('📊 Verification results:');
        console.log('  IndexedDB weeks:', idbWeeks);
        console.log('  localStorage weeks:', lsWeeks);
        
        if (idbWeeks === lsWeeks) {
            console.log('✅ Migration verified - data matches');
            return true;
        } else {
            console.warn('⚠️ Data mismatch detected');
            return false;
        }
        
    } catch (error) {
        console.error('❌ Verification failed:', error);
        return false;
    }
}

/**
 * Rollback to localStorage (if needed)
 */
async function rollbackToLocalStorage() {
    console.log('⏪ Rolling back to localStorage...');
    
    try {
        await trackerDB.clearAll();
        console.log('✅ IndexedDB cleared, using localStorage');
        return true;
    } catch (error) {
        console.error('❌ Rollback failed:', error);
        return false;
    }
}
