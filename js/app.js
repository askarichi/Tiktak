/**
 * Main Application Entry Point
 * Initializes all game modules and manages app lifecycle
 */
const App = (function() {
    let initialized = false;
    let startTime = Date.now();

    /**
     * Initialize the application
     */
    function init() {
        if (initialized) {
            console.warn('[App] Already initialized');
            return;
        }

        console.log('%c⚔️ Rage of Cards ⚔️', 'color: #ffd700; font-size: 24px; font-weight: bold;');
        console.log('[App] Initializing...');

        // Initialize core modules in order
        GameState.init();
        UI.init();

        // Initialize feature modules
        initFeatureModules();

        // Setup app lifecycle
        setupLifecycle();

        // Check for returning player
        handleReturningPlayer();

        initialized = true;
        console.log('[App] Ready!');
    }

    /**
     * Initialize all feature modules
     */
    function initFeatureModules() {
        const modules = [
            { name: 'Cards', module: typeof Cards !== 'undefined' ? Cards : null },
            { name: 'Deck', module: typeof Deck !== 'undefined' ? Deck : null },
            { name: 'Summon', module: typeof Summon !== 'undefined' ? Summon : null },
            { name: 'Enhance', module: typeof Enhance !== 'undefined' ? Enhance : null },
            { name: 'Evolve', module: typeof Evolve !== 'undefined' ? Evolve : null },
            { name: 'Battle', module: typeof Battle !== 'undefined' ? Battle : null },
            { name: 'Guild', module: typeof Guild !== 'undefined' ? Guild : null },
            { name: 'DailyRewards', module: typeof DailyRewards !== 'undefined' ? DailyRewards : null },
            { name: 'Rankings', module: typeof Rankings !== 'undefined' ? Rankings : null },
            { name: 'Chat', module: typeof Chat !== 'undefined' ? Chat : null },
            { name: 'DragonRaid', module: typeof DragonRaid !== 'undefined' ? DragonRaid : null }
        ];

        modules.forEach(({ name, module }) => {
            if (module && typeof module.init === 'function') {
                try {
                    module.init();
                    console.log(`[App] ${name} module initialized`);
                } catch (error) {
                    console.error(`[App] ${name} module error:`, error);
                }
            }
        });
    }

    /**
     * Setup app lifecycle handlers
     */
    function setupLifecycle() {
        // Track play time
        setInterval(() => {
            const playTime = Math.floor((Date.now() - startTime) / 1000);
            GameState.increment('statistics.totalPlayTime', 1);
        }, 1000);

        // Stamina regeneration
        setInterval(regenerateStamina, 10000);

        // Handle visibility changes
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                onAppBackground();
            } else {
                onAppForeground();
            }
        });

        // Handle page unload
        window.addEventListener('beforeunload', () => {
            GameState.save();
        });

        // Handle errors
        window.addEventListener('error', (e) => {
            console.error('[App] Error:', e.message);
        });
    }

    /**
     * Handle returning player
     */
    function handleReturningPlayer() {
        const state = GameState.getState();
        const lastSaved = state.lastSaved;
        const now = Date.now();

        if (lastSaved) {
            const hoursSinceLastPlay = (now - lastSaved) / (1000 * 60 * 60);

            if (hoursSinceLastPlay > 0.5) {
                // Calculate and apply offline rewards
                const offlineRewards = calculateOfflineRewards(hoursSinceLastPlay);
                
                if (offlineRewards.stamina > 0 || offlineRewards.gold > 0) {
                    showWelcomeBackMessage(offlineRewards, hoursSinceLastPlay);
                }
            }
        }

        // Check daily login
        checkDailyLogin();
    }

    /**
     * Calculate offline rewards
     */
    function calculateOfflineRewards(hours) {
        const state = GameState.getState();
        const maxHours = 8; // Cap offline rewards at 8 hours
        const effectiveHours = Math.min(hours, maxHours);

        // Stamina regeneration (1 per 5 minutes = 12 per hour)
        const staminaGain = Math.floor(effectiveHours * 12);
        const currentStamina = state.resources.stamina;
        const maxStamina = state.resources.maxStamina;
        const actualStaminaGain = Math.min(staminaGain, maxStamina - currentStamina);

        // Passive gold (based on level)
        const goldPerHour = state.player.level * 10;
        const goldGain = Math.floor(effectiveHours * goldPerHour);

        // Apply rewards
        if (actualStaminaGain > 0) {
            GameState.increment('resources.stamina', actualStaminaGain);
        }
        if (goldGain > 0) {
            GameState.addResources({ gold: goldGain });
        }

        return {
            stamina: actualStaminaGain,
            gold: goldGain,
            hours: effectiveHours
        };
    }

    /**
     * Show welcome back message
     */
    function showWelcomeBackMessage(rewards, hours) {
        const hoursText = hours >= 1 
            ? `${Math.floor(hours)} hour${Math.floor(hours) !== 1 ? 's' : ''}`
            : `${Math.floor(hours * 60)} minutes`;

        const content = `
            <div style="text-align: center;">
                <h2 style="color: #ffd700; margin-bottom: 8px;">Welcome Back!</h2>
                <p style="color: #a0a0a0; font-size: 12px; margin-bottom: 20px;">
                    You were away for ${hoursText}
                </p>
                <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 16px; margin-bottom: 16px;">
                    <p style="font-size: 14px; margin-bottom: 12px;">Offline Rewards:</p>
                    <div style="display: flex; justify-content: center; gap: 20px;">
                        ${rewards.stamina > 0 ? `
                            <div style="text-align: center;">
                                <span style="font-size: 24px;">⚡</span>
                                <div style="color: #4ade80; font-weight: bold;">+${rewards.stamina}</div>
                                <div style="font-size: 10px; color: #a0a0a0;">Stamina</div>
                            </div>
                        ` : ''}
                        ${rewards.gold > 0 ? `
                            <div style="text-align: center;">
                                <span style="font-size: 24px;">💰</span>
                                <div style="color: #fbbf24; font-weight: bold;">+${Utils.formatNumber(rewards.gold)}</div>
                                <div style="font-size: 10px; color: #a0a0a0;">Gold</div>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <button class="btn btn-primary btn-block" id="btn-claim-offline">Collect</button>
            </div>
        `;

        const modal = UI.showModal(content, { showClose: false, closeOnOverlay: false });

        modal.querySelector('#btn-claim-offline').addEventListener('click', () => {
            UI.hideModal(modal);
            Utils.vibrate(50);
        });
    }

    /**
     * Check daily login
     */
    function checkDailyLogin() {
        const state = GameState.getState();
        const today = Utils.startOfDay();
        const lastLogin = state.daily.lastLoginDate;

        if (!lastLogin || !Utils.isSameDay(lastLogin, today)) {
            // New day login
            const yesterday = today - 86400000;
            
            if (lastLogin && Utils.isSameDay(lastLogin, yesterday)) {
                // Consecutive login
                GameState.increment('daily.loginStreak');
            } else if (lastLogin) {
                // Streak broken
                GameState.set('daily.loginStreak', 1);
            } else {
                // First login
                GameState.set('daily.loginStreak', 1);
            }

            GameState.set('daily.lastLoginDate', today);
            GameState.increment('daily.totalLogins');

            console.log('[App] Daily login recorded, streak:', GameState.get('daily.loginStreak'));
        }
    }

    /**
     * Regenerate stamina
     */
    function regenerateStamina() {
        const state = GameState.getState();
        const current = state.resources.stamina;
        const max = state.resources.maxStamina;

        if (current < max) {
            GameState.set('resources.stamina', Math.min(current + 1, max));
        }
    }

    /**
     * Called when app goes to background
     */
    function onAppBackground() {
        GameState.save();
        GameState.createBackup();
        console.log('[App] Backgrounded, state saved');
    }

    /**
     * Called when app returns to foreground
     */
    function onAppForeground() {
        startTime = Date.now(); // Reset session timer
        
        // Recalculate any time-based values
        const state = GameState.getState();
        const lastSaved = state.lastSaved;
        const minutesAway = (Date.now() - lastSaved) / (1000 * 60);

        if (minutesAway > 1) {
            // Regenerate stamina for time away
            const staminaGain = Math.floor(minutesAway / 5);
            if (staminaGain > 0) {
                const current = state.resources.stamina;
                const max = state.resources.maxStamina;
                const newStamina = Math.min(current + staminaGain, max);
                GameState.set('resources.stamina', newStamina);
            }
        }

        UI.updateHeader();
        console.log('[App] Foregrounded');
    }

    /**
     * Get app version
     */
    function getVersion() {
        return '1.0.0';
    }

    /**
     * Check if app is initialized
     */
    function isInitialized() {
        return initialized;
    }

    /**
     * Get session play time in seconds
     */
    function getSessionTime() {
        return Math.floor((Date.now() - startTime) / 1000);
    }

    // Public API
    return {
        init,
        getVersion,
        isInitialized,
        getSessionTime
    };
})();

// Start app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', App.init);
} else {
    App.init();
}
