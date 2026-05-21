/**
 * IndexedDB Wrapper for Daily Tracker
 * Provides simple API for storing and retrieving tracker data
 */

const DB_NAME = 'DailyTrackerDB_v2';
const DB_VERSION = 1;
const STORE_NAME = 'trackerData';

class TrackerDB {
    constructor() {
        this.db = null;
    }

    /**
     * Initialize IndexedDB
     */
    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => {
                console.error('❌ IndexedDB open failed:', request.error);
                reject(request.error);
            };
            
            request.onsuccess = () => {
                this.db = request.result;
                console.log('✅ IndexedDB initialized');
                console.log('📊 Object stores:', Array.from(this.db.objectStoreNames));
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                console.log('🔄 Upgrading database...');
                
                // Delete old store if exists (clean slate)
                if (db.objectStoreNames.contains(STORE_NAME)) {
                    db.deleteObjectStore(STORE_NAME);
                    console.log('🗑️ Deleted old object store');
                }
                
                // Create fresh object store
                const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                
                // Create indexes for efficient querying
                store.createIndex('sprint', 'sprint', { unique: false });
                store.createIndex('week', 'week', { unique: false });
                store.createIndex('timestamp', 'timestamp', { unique: false });
                
                console.log('✅ IndexedDB object store created');
            };
            
            request.onblocked = () => {
                console.warn('⚠️ Database upgrade blocked - close other tabs');
            };
        });
    }

    /**
     * Save complete tracker data
     */
    async saveAll(data) {
        const transaction = this.db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        
        // Save main data object
        await this._promisifyRequest(store.put({
            id: 'mainData',
            ...data,
            timestamp: Date.now()
        }));
        
        console.log('💾 Data saved to IndexedDB');
        return true;
    }

    /**
     * Load complete tracker data
     */
    async loadAll() {
        const transaction = this.db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const data = await this._promisifyRequest(store.get('mainData'));
        
        if (data) {
            console.log('📥 Data loaded from IndexedDB');
            return data;
        }
        
        return null;
    }

    /**
     * Save specific week data
     */
    async saveWeek(sprint, week, weekData) {
        const key = `${sprint}_${week}`;
        const transaction = this.db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        
        await this._promisifyRequest(store.put({
            id: key,
            sprint,
            week,
            data: weekData,
            timestamp: Date.now()
        }));
        
        return true;
    }

    /**
     * Load specific week data
     */
    async loadWeek(sprint, week) {
        const key = `${sprint}_${week}`;
        const transaction = this.db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const result = await this._promisifyRequest(store.get(key));
        
        return result ? result.data : null;
    }

    /**
     * Get all weeks for a sprint
     */
    async getWeeksBySprint(sprint) {
        const transaction = this.db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const index = store.index('sprint');
        const results = await this._promisifyRequest(index.getAll(sprint));
        
        return results;
    }

    /**
     * Clear all data (for testing)
     */
    async clearAll() {
        if (!this.db) {
            console.warn('⚠️ Database not initialized');
            return;
        }
        const transaction = this.db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        await this._promisifyRequest(store.clear());
        console.log('🗑️ IndexedDB cleared');
    }
    
    /**
     * Delete entire database (complete reset)
     */
    async deleteDatabase() {
        if (this.db) {
            this.db.close();
            this.db = null;
        }
        
        return new Promise((resolve, reject) => {
            const request = indexedDB.deleteDatabase(DB_NAME);
            request.onsuccess = () => {
                console.log('🗑️ Database deleted completely');
                resolve();
            };
            request.onerror = () => reject(request.error);
            request.onblocked = () => {
                console.warn('⚠️ Delete blocked - close other tabs');
            };
        });
    }

    /**
     * Helper to convert IDBRequest to Promise
     */
    _promisifyRequest(request) {
        return new Promise((resolve, reject) => {
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
}

// Create global instance
const trackerDB = new TrackerDB();

// Expose methods globally for compatibility
window.initializeStorage = () => trackerDB.init();
window.saveWeekData = (key, data) => trackerDB.saveWeek(key, data);
window.loadWeekData = (key) => {
    const [sprint, week] = key.split('_');
    return trackerDB.loadWeek(sprint, week);
};
window.getAllKeys = async () => {
    await trackerDB.init();
    const transaction = trackerDB.db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    return new Promise((resolve, reject) => {
        const request = store.getAllKeys();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};
