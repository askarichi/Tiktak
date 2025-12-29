/**
 * Game State Management Module
 * Handles all game data persistence with localStorage
 */
const GameState = (function() {
    const STORAGE_KEY = 'rage_of_cards_save_v1';
    const BACKUP_KEY = 'rage_of_cards_backup';
    const AUTO_SAVE_INTERVAL = 30000; // 30 seconds
    const VERSION = '1.0.0';
    
    let state = null;
    let autoSaveTimer = null;
    let listeners = new Map();
    let isDirty = false;

    /**
     * Default state for new players
     */
    function getDefaultState() {
        const now = Date.now();
        return {
            version: VERSION,
            createdAt: now,
            lastSaved: now,
            lastLogin: now,
            
            player: {
                id: Utils.generateId(),
                name: 'Player',
                level: 1,
                exp: 0,
                expToNext: 100,
                title: 'Novice Summoner',
                avatar: '👤',
                realm: 1,
                realmName: 'I',
                attackPower: 0,
                defensePower: 0
            },
            
            resources: {
                stamina: 100,
                maxStamina: 100,
                staminaRegenTime: null,
                staminaRegenRate: 300000, // 5 minutes per stamina
                gold: 1000,
                gems: 50,
                friendPoints: 0,
                eventTokens: 0
            },
            
            cards: [],
            
            decks: {
                attack: {
                    name: 'Attack Deck',
                    cards: [],
                    maxCards: 5
                },
                defense: {
                    name: 'Defense Deck', 
                    cards: [],
                    maxCards: 5
                }
            },
            
            quest: {
                currentArea: 1,
                currentStage: 1,
                maxArea: 1,
                completedQuests: [],
                questProgress: {}
            },
            
            battle: {
                attackWins: 0,
                attackLosses: 0,
                defenseWins: 0,
                defenseLosses: 0,
                battlePoints: 0,
                highestRank: 0,
                battleLog: [],
                pvpRank: 1000,
                winStreak: 0
            },
            
            guild: {
                id: null,
                name: null,
                role: null,
                contribution: 0,
                joinedAt: null,
                lastDonation: null,
                lastPassiveIncome: null,
                lastDistribution: null
            },
            
            daily: {
                lastLoginDate: null,
                loginStreak: 0,
                totalLogins: 0,
                claimedRewards: [],
                dailyQuests: [],
                lastQuestReset: null
            },
            
            events: {
                dragonRaid: {
                    totalDamage: 0,
                    attacksToday: 0,
                    lastAttack: null,
                    highestHit: 0,
                    claimedTiers: []
                }
            },
            
            achievements: {
                unlocked: [],
                progress: {}
            },
            
            settings: {
                soundEnabled: true,
                musicEnabled: true,
                notificationsEnabled: true,
                vibrationEnabled: true,
                autoPlay: false,
                quality: 'high'
            },
            
            statistics: {
                totalPlayTime: 0,
                sessionsPlayed: 0,
                cardsCollected: 0,
                cardsSummoned: 0,
                cardsEnhanced: 0,
                cardsEvolved: 0,
                questsCompleted: 0,
                battlesWon: 0,
                battlesLost: 0,
                goldEarned: 0,
                goldSpent: 0,
                gemsEarned: 0,
                gemsSpent: 0
            },
            
            tutorial: {
                completed: false,
                step: 0,
                shownTips: []
            }
        };
    }

    /**
     * Initialize the game state
     */
    function init() {
        load();
        startAutoSave();
        trackSession();
        console.log('[GameState] Initialized with player:', state.player.name);
    }

    /**
     * Load state from localStorage
     */
    function load() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                state = migrateState(parsed);
                console.log('[GameState] Loaded existing save');
            } else {
                state = getDefaultState();
                save();
                console.log('[GameState] Created new game');
            }
        } catch (error) {
            console.error('[GameState] Load error:', error);
            tryRestoreBackup();
        }
        notifyAllListeners();
    }

    /**
     * Save state to localStorage
     */
    function save() {
        try {
            state.lastSaved = Date.now();
            const saveData = JSON.stringify(state);
            localStorage.setItem(STORAGE_KEY, saveData);
            isDirty = false;
            console.log('[GameState] Saved');
            return true;
        } catch (error) {
            console.error('[GameState] Save error:', error);
            return false;
        }
    }

    /**
     * Create a backup of current state
     */
    function createBackup() {
        try {
            const backupData = JSON.stringify(state);
            localStorage.setItem(BACKUP_KEY, backupData);
            console.log('[GameState] Backup created');
        } catch (error) {
            console.error('[GameState] Backup error:', error);
        }
    }

    /**
     * Try to restore from backup
     */
    function tryRestoreBackup() {
        try {
            const backup = localStorage.getItem(BACKUP_KEY);
            if (backup) {
                state = migrateState(JSON.parse(backup));
                console.log('[GameState] Restored from backup');
            } else {
                state = getDefaultState();
                console.log('[GameState] No backup, created new game');
            }
        } catch (error) {
            console.error('[GameState] Backup restore failed:', error);
            state = getDefaultState();
        }
    }

    /**
     * Migrate old state versions to current
     */
    function migrateState(oldState) {
        const defaultState = getDefaultState();
        
        function merge(target, source) {
            const result = { ...target };
            for (const key in target) {
                if (source && source.hasOwnProperty(key)) {
                    if (typeof target[key] === 'object' && 
                        target[key] !== null && 
                        !Array.isArray(target[key]) &&
                        typeof source[key] === 'object' &&
                        source[key] !== null &&
                        !Array.isArray(source[key])) {
                        result[key] = merge(target[key], source[key]);
                    } else {
                        result[key] = source[key];
                    }
                }
            }
            return result;
        }
        
        const migrated = merge(defaultState, oldState);
        migrated.version = VERSION;
        return migrated;
    }

    /**
     * Start auto-save timer
     */
    function startAutoSave() {
        if (autoSaveTimer) clearInterval(autoSaveTimer);
        
        autoSaveTimer = setInterval(() => {
            if (isDirty) {
                save();
                createBackup();
            }
        }, AUTO_SAVE_INTERVAL);
    }

    /**
     * Stop auto-save timer
     */
    function stopAutoSave() {
        if (autoSaveTimer) {
            clearInterval(autoSaveTimer);
            autoSaveTimer = null;
        }
    }

    /**
     * Track new session
     */
    function trackSession() {
        state.statistics.sessionsPlayed++;
        state.lastLogin = Date.now();
        markDirty();
    }

    /**
     * Mark state as needing save
     */
    function markDirty() {
        isDirty = true;
    }

    /**
     * Get entire state (read-only copy)
     */
    function getState() {
        return Utils.deepClone(state);
    }

    /**
     * Get specific value by path (e.g., 'player.level')
     */
    function get(path) {
        const keys = path.split('.');
        let value = state;
        
        for (const key of keys) {
            if (value && typeof value === 'object' && key in value) {
                value = value[key];
            } else {
                return undefined;
            }
        }
        
        return typeof value === 'object' ? Utils.deepClone(value) : value;
    }

    /**
     * Set specific value by path
     */
    function set(path, value) {
        const keys = path.split('.');
        let obj = state;
        
        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i];
            if (!(key in obj) || typeof obj[key] !== 'object') {
                obj[key] = {};
            }
            obj = obj[key];
        }
        
        const finalKey = keys[keys.length - 1];
        const oldValue = obj[finalKey];
        obj[finalKey] = value;
        
        markDirty();
        notifyListeners(path, value, oldValue);
    }

    /**
     * Update nested object with partial data
     */
    function update(path, updates) {
        const current = get(path);
        if (typeof current === 'object' && current !== null && !Array.isArray(current)) {
            set(path, { ...current, ...updates });
        } else {
            set(path, updates);
        }
    }

    /**
     * Increment a numeric value
     */
    function increment(path, amount = 1) {
        const current = get(path) || 0;
        set(path, current + amount);
        return current + amount;
    }

    /**
     * Decrement a numeric value (with optional minimum)
     */
    function decrement(path, amount = 1, min = null) {
        const current = get(path) || 0;
        let newValue = current - amount;
        if (min !== null) newValue = Math.max(newValue, min);
        set(path, newValue);
        return newValue;
    }

    /**
     * Push item to array at path
     */
    function push(path, item) {
        const arr = get(path) || [];
        arr.push(item);
        set(path, arr);
        return arr.length;
    }

    /**
     * Remove item from array at path
     */
    function remove(path, predicate) {
        const arr = get(path) || [];
        const index = typeof predicate === 'function' 
            ? arr.findIndex(predicate)
            : arr.indexOf(predicate);
            
        if (index > -1) {
            arr.splice(index, 1);
            set(path, arr);
            return true;
        }
        return false;
    }

    /**
     * Subscribe to all state changes
     */
    function subscribe(callback) {
        const id = Utils.generateId();
        listeners.set(id, { callback, path: null });
        return () => listeners.delete(id);
    }

    /**
     * Subscribe to specific path changes
     */
    function subscribeToPath(path, callback) {
        const id = Utils.generateId();
        listeners.set(id, { callback, path });
        return () => listeners.delete(id);
    }

    /**
     * Notify listeners about state change
     */
    function notifyListeners(changedPath, newValue, oldValue) {
        listeners.forEach(({ callback, path }) => {
            if (!path || changedPath.startsWith(path)) {
                try {
                    callback(getState(), { path: changedPath, newValue, oldValue });
                } catch (error) {
                    console.error('[GameState] Listener error:', error);
                }
            }
        });
    }

    /**
     * Notify all listeners with full state
     */
    function notifyAllListeners() {
        listeners.forEach(({ callback }) => {
            try {
                callback(getState(), null);
            } catch (error) {
                console.error('[GameState] Listener error:', error);
            }
        });
    }

    /**
     * Reset game to default state
     */
    function reset() {
        createBackup();
        state = getDefaultState();
        save();
        notifyAllListeners();
        console.log('[GameState] Game reset');
    }

    /**
     * Export state as JSON string
     */
    function exportSave() {
        return JSON.stringify(state, null, 2);
    }

    /**
     * Import state from JSON string
     */
    function importSave(jsonString) {
        try {
            createBackup();
            const imported = JSON.parse(jsonString);
            state = migrateState(imported);
            save();
            notifyAllListeners();
            console.log('[GameState] Save imported');
            return { success: true };
        } catch (error) {
            console.error('[GameState] Import error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Check if player can afford a cost
     */
    function canAfford(costs) {
        for (const [resource, amount] of Object.entries(costs)) {
            const current = get(`resources.${resource}`) || 0;
            if (current < amount) return false;
        }
        return true;
    }

    /**
     * Spend resources (returns false if cannot afford)
     */
    function spendResources(costs) {
        if (!canAfford(costs)) return false;
        
        for (const [resource, amount] of Object.entries(costs)) {
            decrement(`resources.${resource}`, amount, 0);
            increment(`statistics.${resource}Spent`, amount);
        }
        return true;
    }

    /**
     * Add resources
     */
    function addResources(rewards) {
        for (const [resource, amount] of Object.entries(rewards)) {
            increment(`resources.${resource}`, amount);
            increment(`statistics.${resource}Earned`, amount);
        }
    }

    // Public API
    return {
        init,
        load,
        save,
        getState,
        get,
        set,
        update,
        increment,
        decrement,
        push,
        remove,
        subscribe,
        subscribeToPath,
        reset,
        exportSave,
        importSave,
        canAfford,
        spendResources,
        addResources,
        stopAutoSave,
        createBackup
    };
})();
