/**
 * UI Management Module
 * Handles screen transitions, navigation, and UI updates
 */
const UI = (function() {
    let currentScreen = 'home';
    const screenHistory = [];
    const MAX_HISTORY = 10;

    /**
     * Initialize UI module
     */
    function init() {
        setupNavigation();
        setupHomeMenu();
        setupMoreMenu();
        setupGlobalEvents();
        subscribeToState();
        updateTopBar();
        renderActiveTeam();
        console.log('[UI] Initialized');
    }

    /**
     * Setup bottom navigation bar
     */
    function setupNavigation() {
        const navButtons = document.querySelectorAll('.nav-btn');
        
        navButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const screen = btn.dataset.screen;
                if (screen) {
                    navigateTo(screen);
                    Utils.vibrate(20);
                }
            });
        });
    }

    /**
     * Setup home screen menu buttons
     */
    function setupHomeMenu() {
        const menuButtons = document.querySelectorAll('.menu-btn');
        
        menuButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                handleHomeAction(action);
                Utils.vibrate(20);
            });
        });
    }

    /**
     * Handle home menu actions
     */
    function handleHomeAction(action) {
        switch (action) {
            case 'cards':
                showCardCollection();
                break;
            case 'deck':
                openDeckBuilder('attack');
                break;
            case 'shop':
                showShopModal();
                break;
            case 'summon':
                showShopModal();
                break;
            case 'enhance':
                // Open enhance modal
                if (typeof Enhance !== 'undefined' && Enhance.openWithCard) {
                    Enhance.openWithCard();
                } else {
                    showToast('Enhance feature coming soon!', 'info');
                }
                break;
            case 'evolve':
                // Open evolve modal
                if (typeof Evolve !== 'undefined' && Evolve.openWithCard) {
                    Evolve.openWithCard();
                } else {
                    showToast('Evolve feature coming soon!', 'info');
                }
                break;
            case 'daily':
                // Open daily rewards
                if (typeof DailyRewards !== 'undefined' && DailyRewards.showDailyRewardsModal) {
                    DailyRewards.showDailyRewardsModal();
                } else {
                    showToast('Daily rewards coming soon!', 'info');
                }
                break;
            default:
                console.log(`[UI] Home action: ${action}`);
        }
    }

    /**
     * Setup more screen menu
     */
    function setupMoreMenu() {
        const moreButtons = document.querySelectorAll('.more-btn');
        
        moreButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.action;
                handleMoreAction(action);
                Utils.vibrate(20);
            });
        });
    }

    /**
     * Handle more menu actions
     */
    function handleMoreAction(action) {
        switch (action) {
            case 'rankings':
                showSubScreen('rankings');
                break;
            case 'events':
                // Open Dragon Raid event
                if (typeof DragonRaid !== 'undefined') {
                    DragonRaid.openDragonRaidScreen();
                } else {
                    showToast('No active events', 'info');
                }
                break;
            case 'chat':
                showSubScreen('chat');
                break;
            case 'settings':
                showSettingsModal();
                break;
            case 'profile':
                showProfileModal();
                break;
            default:
                console.log(`[UI] More action: ${action}`);
        }
    }

    /**
     * Setup global event listeners
     */
    function setupGlobalEvents() {
        // Handle browser back button
        window.addEventListener('popstate', (e) => {
            if (screenHistory.length > 0) {
                const prevScreen = screenHistory.pop();
                showScreen(prevScreen, false);
            }
        });

        // Save on visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                GameState.save();
            }
        });

        // Save before unload
        window.addEventListener('beforeunload', () => {
            GameState.save();
        });

        // Handle orientation change
        window.addEventListener('orientationchange', () => {
            setTimeout(updateLayout, 100);
        });
        
        // Setup top bar interactions
        setupTopBarEvents();
    }

    /**
     * Setup top bar interactive elements
     */
    function setupTopBarEvents() {
        // Energy add button
        const addEnergyBtn = document.getElementById('btn-add-energy');
        if (addEnergyBtn) {
            addEnergyBtn.addEventListener('click', () => {
                showEnergyRefillModal();
                Utils.vibrate(20);
            });
        }
        
        // Gems currency click
        const gemsEl = document.getElementById('currency-gems');
        if (gemsEl) {
            gemsEl.addEventListener('click', () => {
                showGemsShopModal();
                Utils.vibrate(20);
            });
        }
        
        // Gold currency click
        const goldEl = document.getElementById('currency-gold');
        if (goldEl) {
            goldEl.addEventListener('click', () => {
                showGoldShopModal();
                Utils.vibrate(20);
            });
        }
        
        // Player avatar/identity click
        const avatarEl = document.getElementById('player-avatar');
        if (avatarEl) {
            avatarEl.addEventListener('click', () => {
                showProfileModal();
                Utils.vibrate(20);
            });
        }
    }

    /**
     * Show energy refill modal
     */
    function showEnergyRefillModal() {
        const state = GameState.getState();
        const currentEnergy = state.resources.stamina;
        const maxEnergy = state.resources.maxStamina;
        const refillCost = 10; // gems
        
        const content = `
            <div style="text-align: center;">
                <h2 style="color: #ffd700; margin-bottom: 16px;">⚡ Refill Energy</h2>
                <div style="font-size: 48px; margin-bottom: 16px;">⚡</div>
                <div style="margin-bottom: 20px;">
                    <span style="font-size: 24px; color: #4ade80;">${currentEnergy}</span>
                    <span style="color: #666;"> / ${maxEnergy}</span>
                </div>
                <div class="divider"></div>
                <div style="margin: 16px 0;">
                    <p style="font-size: 13px; color: #a0a0a0; margin-bottom: 12px;">Fully restore your energy?</p>
                    <div style="display: flex; align-items: center; justify-content: center; gap: 8px;">
                        <span style="font-size: 18px;">💎</span>
                        <span style="font-size: 20px; font-weight: bold; color: #60a5fa;">${refillCost}</span>
                        <span style="color: #666;">Gems</span>
                    </div>
                </div>
                <div style="display: flex; gap: 10px; margin-top: 20px;">
                    <button class="btn btn-secondary" style="flex: 1;" id="btn-refill-cancel">Cancel</button>
                    <button class="btn btn-primary" style="flex: 1;" id="btn-refill-confirm" ${state.resources.gems < refillCost ? 'disabled' : ''}>
                        Refill
                    </button>
                </div>
            </div>
        `;
        
        const modal = showModal(content);
        
        modal.querySelector('#btn-refill-cancel').addEventListener('click', () => {
            hideModal(modal);
        });
        
        modal.querySelector('#btn-refill-confirm').addEventListener('click', () => {
            if (GameState.get('resources.gems') >= refillCost) {
                GameState.decrement('resources.gems', refillCost);
                GameState.set('resources.stamina', maxEnergy);
                hideModal(modal);
                showToast('Energy fully restored!', 'success');
                Utils.vibrate([50, 30, 50]);
            } else {
                showToast('Not enough gems!', 'error');
            }
        });
    }

    /**
     * Show gems shop modal
     */
    function showGemsShopModal() {
        const state = GameState.getState();
        
        const gemPackages = [
            { amount: 60, price: '$0.99', bonus: 0 },
            { amount: 330, price: '$4.99', bonus: 30 },
            { amount: 700, price: '$9.99', bonus: 100 },
            { amount: 1500, price: '$19.99', bonus: 300 },
            { amount: 4000, price: '$49.99', bonus: 1000 },
            { amount: 8500, price: '$99.99', bonus: 2500 }
        ];
        
        const packagesHtml = gemPackages.map(pkg => `
            <div class="shop-item" data-amount="${pkg.amount + pkg.bonus}">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="font-size: 24px;">💎</span>
                    <div>
                        <div style="font-weight: bold; color: #60a5fa;">${Utils.formatNumber(pkg.amount)}</div>
                        ${pkg.bonus > 0 ? `<div style="font-size: 10px; color: #4ade80;">+${pkg.bonus} Bonus</div>` : ''}
                    </div>
                </div>
                <button class="btn btn-sm btn-gold">${pkg.price}</button>
            </div>
        `).join('');
        
        const content = `
            <div>
                <h2 style="color: #ffd700; text-align: center; margin-bottom: 16px;">💎 Gem Shop</h2>
                <div style="text-align: center; margin-bottom: 16px; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                    <span style="color: #666;">Current: </span>
                    <span style="font-size: 18px; font-weight: bold; color: #60a5fa;">${Utils.formatNumber(state.resources.gems)}</span>
                </div>
                <div class="shop-list" style="display: flex; flex-direction: column; gap: 8px; max-height: 300px; overflow-y: auto;">
                    ${packagesHtml}
                </div>
            </div>
            <style>
                .shop-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px;
                    background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                    border: 1px solid #5d3b8e;
                    border-radius: 8px;
                }
            </style>
        `;
        
        const modal = showModal(content);
        
        // For demo purposes, clicking a package gives gems
        modal.querySelectorAll('.shop-item').forEach(item => {
            item.querySelector('button').addEventListener('click', () => {
                const amount = parseInt(item.dataset.amount);
                GameState.increment('resources.gems', amount);
                hideModal(modal);
                showToast(`+${Utils.formatNumber(amount)} Gems!`, 'success');
                Utils.vibrate([50, 30, 50, 30, 50]);
            });
        });
    }

    /**
     * Show gold shop modal
     */
    function showGoldShopModal() {
        const state = GameState.getState();
        
        const goldPackages = [
            { amount: 10000, cost: 10, icon: '💎' },
            { amount: 50000, cost: 45, icon: '💎' },
            { amount: 120000, cost: 90, icon: '💎' },
            { amount: 300000, cost: 180, icon: '💎' }
        ];
        
        const packagesHtml = goldPackages.map(pkg => `
            <div class="shop-item" data-amount="${pkg.amount}" data-cost="${pkg.cost}">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="font-size: 24px;">💰</span>
                    <div style="font-weight: bold; color: #fbbf24;">${Utils.formatNumberShort(pkg.amount)}</div>
                </div>
                <button class="btn btn-sm btn-primary" ${state.resources.gems < pkg.cost ? 'style="opacity: 0.5"' : ''}>
                    ${pkg.icon} ${pkg.cost}
                </button>
            </div>
        `).join('');
        
        const content = `
            <div>
                <h2 style="color: #ffd700; text-align: center; margin-bottom: 16px;">💰 Gold Shop</h2>
                <div style="text-align: center; margin-bottom: 16px; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                    <span style="color: #666;">Current: </span>
                    <span style="font-size: 18px; font-weight: bold; color: #fbbf24;">${Utils.formatNumber(state.resources.gold)}</span>
                </div>
                <div class="shop-list" style="display: flex; flex-direction: column; gap: 8px;">
                    ${packagesHtml}
                </div>
            </div>
            <style>
                .shop-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px;
                    background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                    border: 1px solid #5d3b8e;
                    border-radius: 8px;
                }
            </style>
        `;
        
        const modal = showModal(content);
        
        modal.querySelectorAll('.shop-item').forEach(item => {
            item.querySelector('button').addEventListener('click', () => {
                const amount = parseInt(item.dataset.amount);
                const cost = parseInt(item.dataset.cost);
                
                if (GameState.get('resources.gems') >= cost) {
                    GameState.decrement('resources.gems', cost);
                    GameState.increment('resources.gold', amount);
                    hideModal(modal);
                    showToast(`+${Utils.formatNumberShort(amount)} Gold!`, 'success');
                    Utils.vibrate([50, 30, 50]);
                } else {
                    showToast('Not enough gems!', 'error');
                }
            });
        });
    }

    /**
     * Show shop modal with summon functionality
     */
    function showShopModal() {
        const state = GameState.getState();
        const lastFreeSummon = state.daily.lastFreeSummon || 0;
        const now = Date.now();
        const canFreeSummon = (now - lastFreeSummon) >= 24 * 60 * 60 * 1000;
        const timeUntilFree = canFreeSummon ? 0 : Math.ceil((24 * 60 * 60 * 1000 - (now - lastFreeSummon)) / 1000);
        
        const formatTime = (seconds) => {
            const h = Math.floor(seconds / 3600);
            const m = Math.floor((seconds % 3600) / 60);
            const s = seconds % 60;
            return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        };
        
        const content = `
            <div class="shop-modal">
                <h2 style="color: #ffd700; text-align: center; margin-bottom: 16px;">🛒 Shop</h2>
                
                <div class="shop-tabs" style="display: flex; gap: 4px; margin-bottom: 16px;">
                    <button class="shop-tab active" data-tab="summon">✨ Summon</button>
                    <button class="shop-tab" data-tab="gems">💎 Gems</button>
                    <button class="shop-tab" data-tab="gold">💰 Gold</button>
                </div>
                
                <div class="shop-content" id="shop-content">
                    <!-- Summon Tab Content -->
                    <div class="shop-summon-content">
                        <div style="text-align: center; margin-bottom: 16px;">
                            <div style="font-size: 64px; margin-bottom: 8px;">✨</div>
                            <div style="color: #a0a0a0; font-size: 12px;">Summon powerful heroes!</div>
                            <div style="margin-top: 8px; padding: 8px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                                <span style="color: #808080;">Your Gems:</span>
                                <span style="color: #60a5fa; font-weight: bold; font-size: 18px; margin-left: 8px;">💎 ${Utils.formatNumber(state.resources.gems)}</span>
                            </div>
                        </div>
                        
                        <div style="display: flex; flex-direction: column; gap: 12px;">
                            <!-- Free Summon -->
                            <div class="summon-option" style="background: linear-gradient(180deg, #1b4a2e 0%, #0a2e1a 100%); border: 2px solid #22c55e; border-radius: 12px; padding: 16px; text-align: center;">
                                <div style="font-size: 20px; margin-bottom: 4px;">🎁</div>
                                <div style="font-weight: bold; color: #22c55e; margin-bottom: 4px;">Free Daily Summon</div>
                                ${canFreeSummon ? 
                                    `<button class="btn btn-success" id="btn-free-summon" style="width: 100%;">Summon FREE!</button>` :
                                    `<div style="color: #a0a0a0; font-size: 12px;">Next in: <span id="free-timer">${formatTime(timeUntilFree)}</span></div>`
                                }
                            </div>
                            
                            <!-- Single Summon -->
                            <div class="summon-option" style="background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%); border: 2px solid #6b3fa0; border-radius: 12px; padding: 16px; text-align: center;">
                                <div style="font-size: 20px; margin-bottom: 4px;">⭐</div>
                                <div style="font-weight: bold; color: #fff; margin-bottom: 4px;">Single Summon</div>
                                <div style="color: #a0a0a0; font-size: 11px; margin-bottom: 8px;">1 Random Hero</div>
                                <button class="btn btn-primary" id="btn-single-summon" style="width: 100%;" ${state.resources.gems < 100 ? 'disabled' : ''}>
                                    💎 100 Gems
                                </button>
                            </div>
                            
                            <!-- 10x Summon -->
                            <div class="summon-option" style="background: linear-gradient(180deg, #4a3a0a 0%, #2e2a0a 100%); border: 2px solid #f39c12; border-radius: 12px; padding: 16px; text-align: center;">
                                <div style="font-size: 20px; margin-bottom: 4px;">🌟</div>
                                <div style="font-weight: bold; color: #ffd700; margin-bottom: 4px;">10x Summon</div>
                                <div style="color: #4ade80; font-size: 11px; margin-bottom: 8px;">Guaranteed SR or better!</div>
                                <button class="btn btn-gold" id="btn-multi-summon" style="width: 100%;" ${state.resources.gems < 900 ? 'disabled' : ''}>
                                    💎 900 Gems (10% OFF!)
                                </button>
                            </div>
                        </div>
                        
                        <div style="margin-top: 16px; padding: 12px; background: rgba(0,0,0,0.3); border-radius: 8px;">
                            <div style="font-size: 11px; color: #a0a0a0; text-align: center;">
                                <strong style="color: #ffd700;">Drop Rates:</strong><br>
                                <span style="color: #808080;">N 60%</span> • 
                                <span style="color: #2ecc71;">R 25%</span> • 
                                <span style="color: #3498db;">SR 10%</span> • 
                                <span style="color: #9b59b6;">SSR 4%</span> • 
                                <span style="color: #f39c12;">UR 1%</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <style>
                .shop-tab {
                    flex: 1;
                    padding: 10px;
                    background: rgba(0,0,0,0.3);
                    border: 2px solid #5d3b8e;
                    border-radius: 8px;
                    color: #808080;
                    font-size: 12px;
                    font-weight: bold;
                    cursor: pointer;
                }
                .shop-tab.active {
                    background: linear-gradient(180deg, #6b3fa0 0%, #4a2870 100%);
                    border-color: #8b5fc0;
                    color: #fff;
                }
                .btn-success {
                    background: linear-gradient(180deg, #22c55e 0%, #16a34a 100%);
                    border: 2px solid #4ade80;
                    color: #fff;
                    padding: 12px 20px;
                    border-radius: 8px;
                    font-weight: bold;
                    cursor: pointer;
                }
                .btn-gold {
                    background: linear-gradient(180deg, #f59e0b 0%, #d97706 100%);
                    border: 2px solid #fbbf24;
                    color: #1a0a2e;
                    padding: 12px 20px;
                    border-radius: 8px;
                    font-weight: bold;
                    cursor: pointer;
                }
            </style>
        `;
        
        const modal = showModal(content, { className: 'shop-modal-overlay' });
        
        // Tab switching
        modal.querySelectorAll('.shop-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                modal.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                const tabName = tab.dataset.tab;
                const contentArea = modal.querySelector('#shop-content');
                
                if (tabName === 'summon') {
                    hideModal(modal);
                    showShopModal();
                } else if (tabName === 'gems') {
                    hideModal(modal);
                    showGemsShopModal();
                } else if (tabName === 'gold') {
                    hideModal(modal);
                    showGoldShopModal();
                }
            });
        });
        
        // Free Summon button
        const freeSummonBtn = modal.querySelector('#btn-free-summon');
        if (freeSummonBtn) {
            freeSummonBtn.addEventListener('click', () => {
                hideModal(modal);
                performSummon('free');
            });
        }
        
        // Single Summon button
        const singleSummonBtn = modal.querySelector('#btn-single-summon');
        if (singleSummonBtn) {
            singleSummonBtn.addEventListener('click', () => {
                if (GameState.get('resources.gems') >= 100) {
                    hideModal(modal);
                    performSummon('single');
                } else {
                    showToast('Not enough gems!', 'error');
                }
            });
        }
        
        // Multi Summon button
        const multiSummonBtn = modal.querySelector('#btn-multi-summon');
        if (multiSummonBtn) {
            multiSummonBtn.addEventListener('click', () => {
                if (GameState.get('resources.gems') >= 900) {
                    hideModal(modal);
                    performSummon('multi');
                } else {
                    showToast('Not enough gems!', 'error');
                }
            });
        }
    }

    /**
     * Perform summon
     */
    function performSummon(type) {
        const dropRates = [
            { rarity: 'N', weight: 60 },
            { rarity: 'R', weight: 25 },
            { rarity: 'SR', weight: 10 },
            { rarity: 'SSR', weight: 4 },
            { rarity: 'UR', weight: 1 }
        ];
        
        const rollRarity = () => {
            const total = dropRates.reduce((sum, r) => sum + r.weight, 0);
            let random = Math.random() * total;
            for (const rate of dropRates) {
                random -= rate.weight;
                if (random <= 0) return rate.rarity;
            }
            return 'N';
        };
        
        // Get all card templates
        const allTemplates = Cards.getAllTemplates();
        
        const getRandomCardOfRarity = (rarity) => {
            const templates = allTemplates.filter(t => t.rarity === rarity);
            if (templates.length === 0) {
                // Fallback to any template
                return allTemplates[Math.floor(Math.random() * allTemplates.length)];
            }
            return templates[Math.floor(Math.random() * templates.length)];
        };
        
        let summonCount = 1;
        let cost = 0;
        
        if (type === 'free') {
            summonCount = 1;
            cost = 0;
            GameState.set('daily.lastFreeSummon', Date.now());
        } else if (type === 'single') {
            summonCount = 1;
            cost = 100;
        } else if (type === 'multi') {
            summonCount = 10;
            cost = 900;
        }
        
        // Deduct gems
        if (cost > 0) {
            GameState.decrement('resources.gems', cost);
        }
        
        // Generate cards
        const summonedCards = [];
        let hasSRPlus = false;
        
        for (let i = 0; i < summonCount; i++) {
            let rarity = rollRarity();
            
            // For 10x summon, guarantee at least one SR+
            if (type === 'multi' && i === summonCount - 1 && !hasSRPlus) {
                const srPlusRates = [
                    { rarity: 'SR', weight: 70 },
                    { rarity: 'SSR', weight: 25 },
                    { rarity: 'UR', weight: 5 }
                ];
                const total = srPlusRates.reduce((sum, r) => sum + r.weight, 0);
                let random = Math.random() * total;
                for (const rate of srPlusRates) {
                    random -= rate.weight;
                    if (random <= 0) {
                        rarity = rate.rarity;
                        break;
                    }
                }
            }
            
            if (['SR', 'SSR', 'UR'].includes(rarity)) {
                hasSRPlus = true;
            }
            
            const template = getRandomCardOfRarity(rarity);
            const card = Cards.createCard(template.id, { stars: 1, level: 1 });
            
            // Add to collection
            Cards.addCardToCollection(card);
            summonedCards.push(card);
        }
        
        // Show results
        showSummonResults(summonedCards);
        
        // Update stats
        GameState.increment('statistics.cardsSummoned', summonCount);
    }

    /**
     * Show summon results
     */
    function showSummonResults(cards) {
        const rarityColors = {
            'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db',
            'SSR': '#9b59b6', 'UR': '#f39c12'
        };
        
        const hasRare = cards.some(c => ['SSR', 'UR'].includes(c.rarity));
        
        const cardsHtml = cards.map(card => {
            const color = rarityColors[card.rarity];
            let starsHtml = '';
            for (let i = 0; i < (card.stars || 1); i++) starsHtml += '★';
            
            return `
                <div class="summon-result-card" style="
                    width: ${cards.length > 1 ? '80px' : '120px'};
                    border: 3px solid ${color};
                    border-radius: 12px;
                    overflow: hidden;
                    background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                    ${card.rarity === 'UR' ? 'box-shadow: 0 0 20px ' + color + ';' : ''}
                    ${card.rarity === 'SSR' ? 'box-shadow: 0 0 15px ' + color + ';' : ''}
                ">
                    <div style="height: ${cards.length > 1 ? '50px' : '80px'}; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.3);">
                        <span style="font-size: ${cards.length > 1 ? '32px' : '48px'};">${card.portrait}</span>
                    </div>
                    <div style="padding: 6px; text-align: center;">
                        <div style="color: #ffd700; font-size: ${cards.length > 1 ? '8px' : '10px'};">${starsHtml}</div>
                        <div style="color: ${color}; font-size: ${cards.length > 1 ? '9px' : '11px'}; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${card.name}</div>
                        <div style="color: ${color}; font-size: ${cards.length > 1 ? '8px' : '10px'}; font-weight: bold;">${card.rarity}</div>
                    </div>
                </div>
            `;
        }).join('');
        
        const content = `
            <div style="text-align: center;">
                <h2 style="color: #ffd700; margin-bottom: 16px;">
                    ${hasRare ? '🌟 Amazing Pull! 🌟' : '✨ Summon Result ✨'}
                </h2>
                <div style="
                    display: flex;
                    flex-wrap: wrap;
                    justify-content: center;
                    gap: 10px;
                    margin-bottom: 20px;
                    max-height: 300px;
                    overflow-y: auto;
                    padding: 10px;
                ">
                    ${cardsHtml}
                </div>
                <div style="display: flex; gap: 10px;">
                    <button class="btn btn-secondary" style="flex: 1;" id="btn-summon-close">Close</button>
                    <button class="btn btn-primary" style="flex: 1;" id="btn-summon-again">Summon Again</button>
                </div>
            </div>
        `;
        
        const modal = showModal(content, { showClose: false });
        
        modal.querySelector('#btn-summon-close').addEventListener('click', () => {
            hideModal(modal);
            renderActiveTeam();
            recalculateBattlePower();
        });
        
        modal.querySelector('#btn-summon-again').addEventListener('click', () => {
            hideModal(modal);
            showShopModal();
        });
        
        Utils.vibrate(hasRare ? [100, 50, 100, 50, 200] : [50, 30, 50]);
    }

    /**
     * Subscribe to state changes
     */
    function subscribeToState() {
        GameState.subscribe((state, change) => {
            updateTopBar();
            
            // Handle specific state changes
            if (change && change.path) {
                if (change.path.startsWith('resources')) {
                    animateResourceChange(change);
                }
                if (change.path.startsWith('player')) {
                    animatePlayerChange(change);
                }
                // Re-render active team when cards or deck changes
                if (change.path.startsWith('cards') || change.path.startsWith('decks')) {
                    renderActiveTeam();
                }
            }
        });
    }

    /**
     * Navigate to a main screen
     */
    function navigateTo(screenName, addToHistory = true) {
        if (currentScreen === screenName) return;
        
        if (addToHistory && screenHistory.length < MAX_HISTORY) {
            screenHistory.push(currentScreen);
            history.pushState({ screen: screenName }, '');
        }
        
        showScreen(screenName);
    }

    /**
     * Show a specific screen
     */
    function showScreen(screenName, updateNav = true) {
        const screens = document.querySelectorAll('.screen');
        const targetScreen = document.getElementById(`screen-${screenName}`);
        
        if (!targetScreen) {
            console.warn(`[UI] Screen not found: ${screenName}`);
            return;
        }

        // Hide current screen
        screens.forEach(screen => {
            if (screen.classList.contains('active')) {
                screen.classList.remove('active');
            }
        });

        // Show target screen
        targetScreen.classList.add('active');
        currentScreen = screenName;

        // Update navigation
        if (updateNav) {
            updateNavigation(screenName);
        }

        // Scroll to top
        targetScreen.scrollTop = 0;

        // Trigger screen-specific initialization
        onScreenEnter(screenName);
        
        console.log(`[UI] Screen: ${screenName}`);
    }

    /**
     * Show a sub-screen (modal or overlay)
     */
    function showSubScreen(subScreenName) {
        console.log(`[UI] SubScreen: ${subScreenName}`);
        // Sub-screens will be implemented by their respective modules
        // This is a hook for modules to register their sub-screens
    }

    /**
     * Update navigation bar active state
     */
    function updateNavigation(screenName) {
        const navButtons = document.querySelectorAll('.nav-btn');
        
        navButtons.forEach(btn => {
            if (btn.dataset.screen === screenName) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    /**
     * Handle screen enter events
     */
    function onScreenEnter(screenName) {
        switch (screenName) {
            case 'home':
                renderActiveTeam();
                if (typeof DragonRaid !== 'undefined') {
                    DragonRaid.renderBanner();
                }
                break;
            case 'battle':
                updateBattleScreen();
                break;
            case 'guild':
                updateGuildScreen();
                break;
            case 'quest':
                updateQuestScreen();
                break;
            case 'dragon-raid':
                // Dragon raid screen is handled by DragonRaid module
                break;
            case 'dragon-battle':
                // Dragon battle screen is handled by DragonRaid module
                break;
        }
    }

    /**
     * Update the entire top bar with current player info
     */
    function updateTopBar() {
        const state = GameState.getState();
        
        // Row A: Identity
        const avatarEl = document.getElementById('player-avatar');
        const nameEl = document.getElementById('player-name');
        const realmBadgeEl = document.getElementById('realm-badge');
        const levelTextEl = document.getElementById('player-level-text');
        const clanTextEl = document.getElementById('player-clan-text');
        
        if (avatarEl) avatarEl.textContent = state.player.avatar;
        if (nameEl) nameEl.textContent = state.player.name;
        if (realmBadgeEl) realmBadgeEl.textContent = state.player.realmName || 'I';
        if (levelTextEl) levelTextEl.textContent = `Lv.${state.player.level}`;
        if (clanTextEl) clanTextEl.textContent = state.guild.name || 'No Clan';
        
        // Row A: Currencies
        const gemsValueEl = document.getElementById('gems-value');
        const goldValueEl = document.getElementById('gold-value');
        
        if (gemsValueEl) gemsValueEl.textContent = Utils.formatNumberShort(state.resources.gems);
        if (goldValueEl) goldValueEl.textContent = Utils.formatNumberShort(state.resources.gold);
        
        // Row B: Energy
        const energyFillEl = document.getElementById('energy-fill');
        const energyTextEl = document.getElementById('energy-text');
        const energyPercent = Utils.percentage(state.resources.stamina, state.resources.maxStamina);
        
        if (energyFillEl) {
            energyFillEl.style.width = `${energyPercent}%`;
            // Add low warning class if below 20%
            if (energyPercent < 20) {
                energyFillEl.classList.add('low');
            } else {
                energyFillEl.classList.remove('low');
            }
        }
        if (energyTextEl) {
            energyTextEl.textContent = `${state.resources.stamina} / ${state.resources.maxStamina}`;
        }
        
        // Row C: Experience
        const expFillEl = document.getElementById('exp-fill');
        const expTextEl = document.getElementById('exp-text');
        const expPercent = Utils.percentage(state.player.exp, state.player.expToNext);
        
        if (expFillEl) expFillEl.style.width = `${expPercent}%`;
        if (expTextEl) expTextEl.textContent = `${Math.floor(expPercent)}%`;
        
        // Row D: Battle Power
        const atkValueEl = document.getElementById('power-atk-value');
        const defValueEl = document.getElementById('power-def-value');
        
        if (atkValueEl) atkValueEl.textContent = Utils.formatNumberShort(state.player.attackPower);
        if (defValueEl) defValueEl.textContent = Utils.formatNumberShort(state.player.defensePower);
    }

    /**
     * Legacy updateHeader function - calls updateTopBar
     */
    function updateHeader() {
        updateTopBar();
    }

    /**
     * Animate resource change
     */
    function animateResourceChange(change) {
        const resourceMap = {
            'resources.gold': '#currency-gold',
            'resources.gems': '#currency-gems',
            'resources.stamina': '#energy-fill'
        };

        const selector = resourceMap[change.path];
        if (selector) {
            const el = document.querySelector(selector);
            if (el) {
                el.classList.add('pop');
                setTimeout(() => el.classList.remove('pop'), 300);
            }
        }
    }

    /**
     * Animate player stat changes
     */
    function animatePlayerChange(change) {
        if (change.path === 'player.exp' || change.path === 'player.level') {
            const expFillEl = document.getElementById('exp-fill');
            if (expFillEl) {
                expFillEl.classList.add('animate-pulse');
                setTimeout(() => expFillEl.classList.remove('animate-pulse'), 500);
            }
        }
        
        if (change.path === 'player.attackPower') {
            const atkEl = document.querySelector('.power-atk');
            if (atkEl) {
                atkEl.classList.add('animate-pulse');
                setTimeout(() => atkEl.classList.remove('animate-pulse'), 500);
            }
        }
        
        if (change.path === 'player.defensePower') {
            const defEl = document.querySelector('.power-def');
            if (defEl) {
                defEl.classList.add('animate-pulse');
                setTimeout(() => defEl.classList.remove('animate-pulse'), 500);
            }
        }
    }

    /**
     * Update battle screen
     */
    function updateBattleScreen() {
        const state = GameState.getState();
        
        const attackWins = document.getElementById('attack-wins');
        const defenseWins = document.getElementById('defense-wins');
        const battlePoints = document.getElementById('battle-points');
        const pvpRank = document.getElementById('pvp-rank');
        const winStreak = document.getElementById('win-streak');
        
        if (attackWins) attackWins.textContent = state.battle.attackWins;
        if (defenseWins) defenseWins.textContent = state.battle.defenseWins;
        if (battlePoints) battlePoints.textContent = Utils.formatNumber(state.battle.battlePoints);
        if (pvpRank) pvpRank.textContent = Utils.formatNumber(state.battle.pvpRank || 1000);
        if (winStreak) winStreak.textContent = state.battle.winStreak || 0;
    }

    /**
     * Update guild screen
     */
    function updateGuildScreen() {
        // Use the Guild module's render function if available
        if (typeof Guild !== 'undefined' && Guild.renderGuildScreen) {
            Guild.renderGuildScreen();
            return;
        }

        // Fallback if Guild module not loaded
        const state = GameState.getState();
        const guildContent = document.getElementById('guild-content');
        
        if (!guildContent) return;

        if (state.guild.id) {
            // Player is in a guild - show guild info
            guildContent.innerHTML = `
                <div class="guild-info">
                    <h2>${state.guild.name}</h2>
                    <p>Role: ${state.guild.role}</p>
                    <p>Contribution: ${Utils.formatNumber(state.guild.contribution)}</p>
                </div>
            `;
        }
        // Default "no guild" UI is already in HTML
    }

    /**
     * Update quest screen
     */
    function updateQuestScreen() {
        const state = GameState.getState();
        const questStages = document.getElementById('quest-stages');
        
        if (!questStages) return;

        const currentArea = state.quest.currentArea || 1;
        const currentStage = state.quest.currentStage || 1;
        
        // Area names
        const areaNames = [
            'Mystic Forest',
            'Dark Caverns',
            'Scorched Lands',
            'Frozen Peaks',
            'Shadow Realm'
        ];

        // Update area info
        const areaNameEl = document.getElementById('area-name');
        const areaProgress = document.getElementById('area-progress');
        
        if (areaNameEl) areaNameEl.textContent = `Area ${currentArea}: ${areaNames[(currentArea - 1) % areaNames.length]}`;
        if (areaProgress) areaProgress.textContent = `Stage ${currentStage}/10`;
        
        // Render stages
        questStages.innerHTML = '';
        
        for (let i = 1; i <= 10; i++) {
            const isCompleted = i < currentStage;
            const isCurrent = i === currentStage;
            const isLocked = i > currentStage;
            
            const stageEl = document.createElement('div');
            stageEl.className = `quest-stage ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''} ${isLocked ? 'locked' : ''}`;
            
            const enemies = Math.min(5, 2 + Math.floor(i / 2));
            const energyCost = 5;
            
            stageEl.innerHTML = `
                <div class="stage-info">
                    <div class="stage-number">${i}</div>
                    <div class="stage-details">
                        <div class="stage-name">${isCompleted ? '✓' : isCurrent ? '⚔️' : '🔒'} Stage ${i}</div>
                        <div class="stage-desc">${enemies} enemies • ⚡${energyCost}</div>
                    </div>
                </div>
                ${isCurrent ? `<button class="btn btn-sm btn-primary stage-battle-btn" data-stage="${i}">Battle</button>` : ''}
                ${isCompleted ? '<span class="stage-cleared">Cleared</span>' : ''}
            `;
            
            questStages.appendChild(stageEl);
        }
        
        // Add stage styles if not present
        if (!document.getElementById('quest-stage-styles')) {
            const style = document.createElement('style');
            style.id = 'quest-stage-styles';
            style.textContent = `
                .quest-stage {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px;
                    background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                    border: 1px solid #5d3b8e;
                    border-radius: 8px;
                    margin-bottom: 8px;
                }
                .quest-stage.completed {
                    opacity: 0.7;
                    border-color: #22c55e;
                }
                .quest-stage.current {
                    border-color: #ffd700;
                    box-shadow: 0 0 10px rgba(255, 215, 0, 0.3);
                }
                .quest-stage.locked {
                    opacity: 0.5;
                }
                .stage-info {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }
                .stage-number {
                    width: 32px;
                    height: 32px;
                    background: rgba(0,0,0,0.4);
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: bold;
                    color: #ffd700;
                }
                .quest-stage.completed .stage-number {
                    background: #22c55e;
                    color: #fff;
                }
                .stage-name {
                    font-size: 13px;
                    font-weight: bold;
                    color: #fff;
                }
                .stage-desc {
                    font-size: 11px;
                    color: #a0a0a0;
                }
                .stage-cleared {
                    font-size: 11px;
                    color: #22c55e;
                    font-weight: bold;
                }
            `;
            document.head.appendChild(style);
        }
        
        // Setup battle buttons
        questStages.querySelectorAll('.stage-battle-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const stage = parseInt(btn.dataset.stage);
                if (typeof Battle !== 'undefined') {
                    Battle.startQuestBattle(stage);
                }
                Utils.vibrate(30);
            });
        });
    }

    /**
     * Render the Active Team (MY HEROES) on home screen
     * Displays 5 slots from the attack deck
     */
    function renderActiveTeam() {
        const container = document.getElementById('active-team-slots');
        if (!container) return;
        
        const state = GameState.getState();
        const attackDeck = state.decks.attack.cards || [];
        const allCards = state.cards || [];
        const maxSlots = 5;
        
        // Clear container
        container.innerHTML = '';
        
        // Render 5 slots
        for (let i = 0; i < maxSlots; i++) {
            const cardId = attackDeck[i];
            const card = cardId ? allCards.find(c => c.id === cardId) : null;
            
            if (card) {
                // Filled slot with card
                container.appendChild(createHeroSlot(card, i));
            } else {
                // Empty slot
                container.appendChild(createEmptyHeroSlot(i));
            }
        }
    }

    /**
     * Create a filled hero slot element
     */
    function createHeroSlot(card, slotIndex) {
        const slot = document.createElement('div');
        slot.className = `hero-slot filled rarity-${card.rarity}`;
        slot.dataset.slotIndex = slotIndex;
        slot.dataset.cardId = card.id;
        
        // Generate stars HTML based on card stars (1-5)
        const maxStars = 5;
        const cardStars = card.stars || 1;
        let starsHtml = '';
        for (let s = 0; s < maxStars; s++) {
            if (s < cardStars) {
                starsHtml += '<span class="hero-star">★</span>';
            } else {
                starsHtml += '<span class="hero-star empty">★</span>';
            }
        }
        
        // Get element emoji
        const elementEmojis = {
            fire: '🔥',
            water: '💧',
            earth: '🌍',
            wind: '💨',
            light: '✨',
            dark: '🌙',
            neutral: '⚪'
        };
        const elementEmoji = elementEmojis[card.element] || '⚪';
        
        slot.innerHTML = `
            <div class="hero-portrait">
                <div class="hero-stars">${starsHtml}</div>
                <span class="hero-realm">${card.realm || 'I'}</span>
                <span class="hero-element">${elementEmoji}</span>
                <span class="portrait-icon">${card.portrait || '🦸'}</span>
            </div>
            <div class="hero-info">
                <div class="hero-name">${card.name}</div>
                <div class="hero-level">Lv.${card.level || 1}</div>
            </div>
        `;
        
        // Click to view card details or manage deck
        slot.addEventListener('click', () => {
            showCardDetailModal(card);
            Utils.vibrate(20);
        });
        
        return slot;
    }

    /**
     * Create an empty hero slot element
     */
    function createEmptyHeroSlot(slotIndex) {
        const slot = document.createElement('div');
        slot.className = 'hero-slot empty';
        slot.dataset.slotIndex = slotIndex;
        
        slot.innerHTML = `
            <span class="slot-plus">+</span>
            <span class="slot-text">Empty</span>
        `;
        
        // Click to open deck builder
        slot.addEventListener('click', () => {
            openDeckBuilder();
            Utils.vibrate(20);
        });
        
        return slot;
    }

    /**
     * Show card detail modal
     */
    function showCardDetailModal(card) {
        const elementEmojis = {
            fire: '🔥',
            water: '💧',
            earth: '🌍',
            wind: '💨',
            light: '✨',
            dark: '🌙',
            neutral: '⚪'
        };
        const elementEmoji = elementEmojis[card.element] || '⚪';
        
        // Generate stars
        const maxStars = 5;
        const cardStars = card.stars || 1;
        let starsHtml = '';
        for (let s = 0; s < maxStars; s++) {
            starsHtml += s < cardStars ? '★' : '☆';
        }
        
        // Rarity colors
        const rarityColors = {
            'N': '#808080',
            'R': '#2ecc71',
            'SR': '#3498db',
            'SSR': '#9b59b6',
            'UR': '#f39c12'
        };
        const rarityColor = rarityColors[card.rarity] || '#808080';
        
        const content = `
            <div style="text-align: center;">
                <div style="font-size: 64px; margin-bottom: 12px;">${card.portrait || '🦸'}</div>
                <h2 style="color: ${rarityColor}; margin-bottom: 4px;">${card.name}</h2>
                <div style="color: #ffd700; font-size: 14px; margin-bottom: 4px;">${starsHtml}</div>
                <div style="display: flex; justify-content: center; gap: 8px; margin-bottom: 12px;">
                    <span class="badge" style="background: ${rarityColor};">${card.rarity}</span>
                    <span class="badge badge-primary">${elementEmoji} ${card.element || 'Neutral'}</span>
                    <span class="badge badge-primary">Realm ${card.realm || 'I'}</span>
                </div>
                <div class="divider"></div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; text-align: center; margin-bottom: 16px;">
                    <div class="stat-box">
                        <span class="stat-label">Level</span>
                        <span class="stat-value">${card.level || 1}</span>
                    </div>
                    <div class="stat-box">
                        <span class="stat-label">EXP</span>
                        <span class="stat-value">${card.exp || 0}/${card.expToNext || 100}</span>
                    </div>
                    <div class="stat-box">
                        <span class="stat-label">⚔️ ATK</span>
                        <span class="stat-value" style="color: #f87171;">${Utils.formatNumber(card.attack || 0)}</span>
                    </div>
                    <div class="stat-box">
                        <span class="stat-label">🛡️ DEF</span>
                        <span class="stat-value" style="color: #60a5fa;">${Utils.formatNumber(card.defense || 0)}</span>
                    </div>
                </div>
                ${card.skill ? `
                    <div style="background: rgba(0,0,0,0.3); padding: 10px; border-radius: 8px; text-align: left;">
                        <div style="font-size: 11px; color: #ffd700; margin-bottom: 4px;">⚡ ${card.skill.name}</div>
                        <div style="font-size: 10px; color: #a0a0a0;">${card.skill.description}</div>
                    </div>
                ` : ''}
                <div style="display: flex; gap: 10px; margin-top: 16px;">
                    <button class="btn btn-secondary" style="flex: 1;" id="btn-card-remove">Remove</button>
                    <button class="btn btn-primary" style="flex: 1;" id="btn-card-enhance">Enhance</button>
                    <button class="btn btn-gold" style="flex: 1;" id="btn-card-evolve">Evolve</button>
                </div>
            </div>
        `;
        
        const modal = showModal(content);
        
        modal.querySelector('#btn-card-remove')?.addEventListener('click', () => {
            removeCardFromDeck(card.id);
            hideModal(modal);
        });
        
        modal.querySelector('#btn-card-enhance')?.addEventListener('click', () => {
            hideModal(modal);
            // Open enhance screen with this card
            if (typeof Enhance !== 'undefined' && Enhance.openWithCard) {
                Enhance.openWithCard(card.id);
            } else {
                showToast('Enhance feature coming soon!', 'info');
            }
        });
        
        modal.querySelector('#btn-card-evolve')?.addEventListener('click', () => {
            hideModal(modal);
            // Open evolve screen with this card
            if (typeof Evolve !== 'undefined' && Evolve.openWithCard) {
                Evolve.openWithCard(card.id);
            } else {
                showToast('Evolve feature coming soon!', 'info');
            }
        });
    }

    /**
     * Remove a card from the attack deck
     */
    function removeCardFromDeck(cardId) {
        const attackDeck = GameState.get('decks.attack.cards') || [];
        const index = attackDeck.indexOf(cardId);
        
        if (index > -1) {
            attackDeck.splice(index, 1);
            GameState.set('decks.attack.cards', attackDeck);
            renderActiveTeam();
            recalculateBattlePower();
            showToast('Card removed from deck', 'info');
        }
    }

    /**
     * Show card collection modal
     */
    function showCardCollection() {
        const allCards = Cards.getAllCards();
        
        if (allCards.length === 0) {
            UI.showToast('No cards! Summon some cards first.', 'info');
            return;
        }
        
        // Sort by rarity then level
        const rarityOrder = { 'UR': 0, 'SSR': 1, 'SR': 2, 'R': 3, 'N': 4 };
        allCards.sort((a, b) => {
            const rarityDiff = rarityOrder[a.rarity] - rarityOrder[b.rarity];
            if (rarityDiff !== 0) return rarityDiff;
            return (b.level || 1) - (a.level || 1);
        });
        
        const rarityColors = {
            'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db', 
            'SSR': '#9b59b6', 'UR': '#f39c12'
        };
        
        const cardsHtml = allCards.map(card => {
            const color = rarityColors[card.rarity];
            let starsHtml = '';
            for (let s = 0; s < (card.stars || 1); s++) starsHtml += '★';
            
            return `
                <div class="collection-card" data-card-id="${card.id}" style="border-color: ${color}">
                    <div class="collection-card-portrait">
                        <span class="collection-card-icon">${card.portrait || '🦸'}</span>
                        <span class="collection-card-realm">${card.realm || 'I'}</span>
                    </div>
                    <div class="collection-card-info">
                        <div class="collection-card-stars" style="color: #ffd700">${starsHtml}</div>
                        <div class="collection-card-name" style="color: ${color}">${card.name}</div>
                        <div class="collection-card-level">Lv.${card.level || 1}</div>
                    </div>
                </div>
            `;
        }).join('');
        
        const content = `
            <div class="card-collection">
                <h2 style="color: #ffd700; text-align: center; margin-bottom: 16px;">🃏 My Cards (${allCards.length})</h2>
                <div class="collection-stats">
                    <span>UR: ${allCards.filter(c => c.rarity === 'UR').length}</span>
                    <span>SSR: ${allCards.filter(c => c.rarity === 'SSR').length}</span>
                    <span>SR: ${allCards.filter(c => c.rarity === 'SR').length}</span>
                    <span>R: ${allCards.filter(c => c.rarity === 'R').length}</span>
                    <span>N: ${allCards.filter(c => c.rarity === 'N').length}</span>
                </div>
                <div class="collection-grid">${cardsHtml}</div>
            </div>
            <style>
                .card-collection { max-height: 70vh; overflow: hidden; display: flex; flex-direction: column; }
                .collection-stats { display: flex; justify-content: space-around; padding: 8px; background: rgba(0,0,0,0.3); border-radius: 8px; margin-bottom: 12px; font-size: 11px; color: #a0a0a0; }
                .collection-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; overflow-y: auto; padding: 4px; }
                .collection-card { border: 2px solid; border-radius: 8px; overflow: hidden; background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%); cursor: pointer; transition: transform 0.2s; }
                .collection-card:active { transform: scale(0.95); }
                .collection-card-portrait { height: 55px; display: flex; align-items: center; justify-content: center; position: relative; background: rgba(0,0,0,0.2); }
                .collection-card-icon { font-size: 28px; }
                .collection-card-realm { position: absolute; top: 2px; right: 2px; font-size: 8px; font-weight: bold; background: rgba(107,63,160,0.9); padding: 1px 4px; border-radius: 3px; color: #ffd700; }
                .collection-card-info { padding: 4px; text-align: center; }
                .collection-card-stars { font-size: 8px; }
                .collection-card-name { font-size: 9px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
                .collection-card-level { font-size: 9px; font-weight: bold; color: #ffd700; }
            </style>
        `;
        
        const modal = showModal(content);
        
        // Click card to show details
        modal.querySelectorAll('.collection-card').forEach(el => {
            el.addEventListener('click', () => {
                const cardId = el.dataset.cardId;
                const card = allCards.find(c => c.id === cardId);
                if (card) {
                    hideModal(modal);
                    showCardDetailModal(card);
                }
            });
        });
    }

    /**
     * Open the deck builder
     */
    function openDeckBuilder(deckType = 'attack') {
        // Check if Deck module exists and has show method
        if (typeof Deck !== 'undefined' && Deck.show) {
            Deck.show(deckType);
        } else {
            // Fallback: Show a simple deck builder modal
            showSimpleDeckBuilder();
        }
    }

    /**
     * Simple deck builder modal (fallback if Deck module not ready)
     */
    function showSimpleDeckBuilder() {
        const state = GameState.getState();
        const allCards = state.cards || [];
        const attackDeck = state.decks.attack.cards || [];
        
        if (allCards.length === 0) {
            showToast('No cards available! Summon some cards first.', 'warning');
            return;
        }
        
        // Get available cards (not in deck)
        const availableCards = allCards.filter(card => !attackDeck.includes(card.id));
        
        if (availableCards.length === 0) {
            showToast('All cards are already in your deck!', 'info');
            return;
        }
        
        // Build card list HTML
        const cardsHtml = availableCards.map(card => {
            const rarityColors = {
                'N': '#808080',
                'R': '#2ecc71',
                'SR': '#3498db',
                'SSR': '#9b59b6',
                'UR': '#f39c12'
            };
            const color = rarityColors[card.rarity] || '#808080';
            
            return `
                <div class="deck-builder-card" data-card-id="${card.id}" style="
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px;
                    background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                    border: 2px solid ${color};
                    border-radius: 8px;
                    cursor: pointer;
                ">
                    <span style="font-size: 28px;">${card.portrait || '🦸'}</span>
                    <div style="flex: 1;">
                        <div style="font-weight: bold; color: ${color};">${card.name}</div>
                        <div style="font-size: 10px; color: #a0a0a0;">
                            Lv.${card.level || 1} | ⚔️${card.attack || 0} | 🛡️${card.defense || 0}
                        </div>
                    </div>
                    <span style="color: ${color}; font-weight: bold;">${card.rarity}</span>
                </div>
            `;
        }).join('');
        
        const content = `
            <div>
                <h2 style="color: #ffd700; text-align: center; margin-bottom: 16px;">📚 Add to Deck</h2>
                <p style="text-align: center; font-size: 12px; color: #a0a0a0; margin-bottom: 16px;">
                    Deck: ${attackDeck.length}/5 | Tap a card to add
                </p>
                <div style="display: flex; flex-direction: column; gap: 8px; max-height: 300px; overflow-y: auto;">
                    ${cardsHtml}
                </div>
            </div>
        `;
        
        const modal = showModal(content);
        
        modal.querySelectorAll('.deck-builder-card').forEach(el => {
            el.addEventListener('click', () => {
                const cardId = el.dataset.cardId;
                addCardToDeck(cardId);
                hideModal(modal);
            });
        });
    }

    /**
     * Add a card to the attack deck
     */
    function addCardToDeck(cardId) {
        const attackDeck = GameState.get('decks.attack.cards') || [];
        const maxCards = GameState.get('decks.attack.maxCards') || 5;
        
        if (attackDeck.length >= maxCards) {
            showToast('Deck is full! Remove a card first.', 'warning');
            return;
        }
        
        if (attackDeck.includes(cardId)) {
            showToast('Card already in deck!', 'warning');
            return;
        }
        
        attackDeck.push(cardId);
        GameState.set('decks.attack.cards', attackDeck);
        renderActiveTeam();
        recalculateBattlePower();
        showToast('Card added to deck!', 'success');
    }

    /**
     * Recalculate player's battle power based on deck
     */
    function recalculateBattlePower() {
        const state = GameState.getState();
        const attackDeck = state.decks.attack.cards || [];
        const defenseDeck = state.decks.defense.cards || [];
        const allCards = state.cards || [];
        
        // Calculate attack power from attack deck
        let totalAttack = 0;
        attackDeck.forEach(cardId => {
            const card = allCards.find(c => c.id === cardId);
            if (card) {
                totalAttack += card.attack || 0;
            }
        });
        
        // Calculate defense power from defense deck (or attack deck if defense is empty)
        let totalDefense = 0;
        const defDeckToUse = defenseDeck.length > 0 ? defenseDeck : attackDeck;
        defDeckToUse.forEach(cardId => {
            const card = allCards.find(c => c.id === cardId);
            if (card) {
                totalDefense += card.defense || 0;
            }
        });
        
        GameState.set('player.attackPower', totalAttack);
        GameState.set('player.defensePower', totalDefense);
    }

    /**
     * Update layout on resize/orientation
     */
    function updateLayout() {
        // Handle any layout adjustments needed
        renderActiveTeam();
    }

    /**
     * Get current screen name
     */
    function getCurrentScreen() {
        return currentScreen;
    }

    /**
     * Go back to previous screen
     */
    function goBack() {
        if (screenHistory.length > 0) {
            const prevScreen = screenHistory.pop();
            showScreen(prevScreen, false);
            return true;
        }
        return false;
    }

    /**
     * Show a modal popup
     */
    function showModal(content, options = {}) {
        const defaults = {
            showClose: true,
            closeOnOverlay: true,
            className: '',
            onClose: null
        };
        const opts = { ...defaults, ...options };

        const modal = document.createElement('div');
        modal.className = `modal-overlay ${opts.className}`;
        modal.innerHTML = `
            <div class="modal-container animate-scaleIn">
                ${opts.showClose ? '<button class="modal-close">✕</button>' : ''}
                <div class="modal-content">
                    ${content}
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Setup close handlers
        const closeBtn = modal.querySelector('.modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => hideModal(modal, opts.onClose));
        }

        if (opts.closeOnOverlay) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    hideModal(modal, opts.onClose);
                }
            });
        }

        // Animate in
        requestAnimationFrame(() => {
            modal.classList.add('active');
        });

        return modal;
    }

    /**
     * Hide a modal
     */
    function hideModal(modal, onClose = null) {
        modal.classList.remove('active');
        const container = modal.querySelector('.modal-container');
        if (container) {
            container.classList.remove('animate-scaleIn');
            container.classList.add('animate-scaleOut');
        }
        
        setTimeout(() => {
            modal.remove();
            if (onClose) onClose();
        }, 300);
    }

    /**
     * Show settings modal
     */
    function showSettingsModal() {
        const state = GameState.getState();
        const content = `
            <h2 style="color: #ffd700; text-align: center; margin-bottom: 20px;">⚙️ Settings</h2>
            <div class="settings-list">
                <div class="setting-item">
                    <span>Sound Effects</span>
                    <button class="toggle-btn ${state.settings.soundEnabled ? 'active' : ''}" data-setting="soundEnabled">
                        ${state.settings.soundEnabled ? 'ON' : 'OFF'}
                    </button>
                </div>
                <div class="setting-item">
                    <span>Music</span>
                    <button class="toggle-btn ${state.settings.musicEnabled ? 'active' : ''}" data-setting="musicEnabled">
                        ${state.settings.musicEnabled ? 'ON' : 'OFF'}
                    </button>
                </div>
                <div class="setting-item">
                    <span>Vibration</span>
                    <button class="toggle-btn ${state.settings.vibrationEnabled ? 'active' : ''}" data-setting="vibrationEnabled">
                        ${state.settings.vibrationEnabled ? 'ON' : 'OFF'}
                    </button>
                </div>
            </div>
            <div class="divider"></div>
            <div style="display: flex; flex-direction: column; gap: 10px;">
                <button class="btn btn-secondary btn-block" id="btn-export-save">Export Save</button>
                <button class="btn btn-danger btn-block" id="btn-reset-game">Reset Game</button>
            </div>
        `;

        const modal = showModal(content);

        // Setup toggle buttons
        modal.querySelectorAll('.toggle-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const setting = btn.dataset.setting;
                const current = GameState.get(`settings.${setting}`);
                GameState.set(`settings.${setting}`, !current);
                btn.classList.toggle('active');
                btn.textContent = !current ? 'ON' : 'OFF';
            });
        });

        // Export save
        modal.querySelector('#btn-export-save')?.addEventListener('click', () => {
            const saveData = GameState.exportSave();
            const blob = new Blob([saveData], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `rage_of_cards_save_${Date.now()}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('Save exported!', 'success');
        });

        // Reset game
        modal.querySelector('#btn-reset-game')?.addEventListener('click', () => {
            if (confirm('Are you sure you want to reset all progress? This cannot be undone!')) {
                GameState.reset();
                hideModal(modal);
                showToast('Game reset!', 'info');
                location.reload();
            }
        });

        // Add settings styles
        const style = document.createElement('style');
        style.textContent = `
            .settings-list { display: flex; flex-direction: column; gap: 12px; }
            .setting-item { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; }
            .setting-item span { font-size: 14px; }
            .toggle-btn { 
                padding: 8px 20px; 
                border-radius: 20px; 
                border: 2px solid #5d3b8e;
                background: rgba(0,0,0,0.3);
                color: #808080;
                font-weight: bold;
                cursor: pointer;
            }
            .toggle-btn.active { 
                background: #6b3fa0; 
                color: #fff;
                border-color: #8b5fc0;
            }
        `;
        modal.appendChild(style);
    }

    /**
     * Show profile modal
     */
    function showProfileModal() {
        const state = GameState.getState();
        const content = `
            <div style="text-align: center;">
                <div class="avatar avatar-lg" style="margin: 0 auto 16px;">${state.player.avatar}</div>
                <h2 style="color: #ffd700; margin-bottom: 4px;">${state.player.name}</h2>
                <p style="color: #a0a0a0; font-size: 12px;">${state.player.title}</p>
                <div class="divider"></div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; text-align: center;">
                    <div class="stat-box">
                        <span class="stat-label">Level</span>
                        <span class="stat-value">${state.player.level}</span>
                    </div>
                    <div class="stat-box">
                        <span class="stat-label">Cards</span>
                        <span class="stat-value">${state.cards.length}</span>
                    </div>
                    <div class="stat-box">
                        <span class="stat-label">Quests</span>
                        <span class="stat-value">${state.statistics.questsCompleted}</span>
                    </div>
                    <div class="stat-box">
                        <span class="stat-label">Battles Won</span>
                        <span class="stat-value">${state.statistics.battlesWon}</span>
                    </div>
                </div>
            </div>
        `;

        showModal(content);
    }

    /**
     * Show a toast notification
     */
    function showToast(message, type = 'info', duration = 3000) {
        const container = document.querySelector('.toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;

        container.appendChild(toast);

        requestAnimationFrame(() => {
            toast.classList.add('show');
        });

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    /**
     * Show loading overlay
     */
    function showLoading(message = 'Loading...') {
        let loader = document.querySelector('.loading-overlay');
        
        if (!loader) {
            loader = document.createElement('div');
            loader.className = 'loading-overlay';
            loader.innerHTML = `
                <div class="loading-spinner"></div>
                <div class="loading-message">${message}</div>
            `;
            document.body.appendChild(loader);
        } else {
            loader.querySelector('.loading-message').textContent = message;
        }

        requestAnimationFrame(() => {
            loader.classList.add('active');
        });

        return loader;
    }

    /**
     * Hide loading overlay
     */
    function hideLoading() {
        const loader = document.querySelector('.loading-overlay');
        if (loader) {
            loader.classList.remove('active');
        }
    }

    /**
     * Show confirmation dialog
     */
    function confirm(message, options = {}) {
        return new Promise((resolve) => {
            const content = `
                <div style="text-align: center;">
                    <p style="margin-bottom: 20px; font-size: 14px;">${message}</p>
                    <div style="display: flex; gap: 10px;">
                        <button class="btn btn-secondary" style="flex: 1;" data-action="cancel">
                            ${options.cancelText || 'Cancel'}
                        </button>
                        <button class="btn btn-primary" style="flex: 1;" data-action="confirm">
                            ${options.confirmText || 'Confirm'}
                        </button>
                    </div>
                </div>
            `;

            const modal = showModal(content, { showClose: false, closeOnOverlay: false });

            modal.querySelector('[data-action="cancel"]').addEventListener('click', () => {
                hideModal(modal);
                resolve(false);
            });

            modal.querySelector('[data-action="confirm"]').addEventListener('click', () => {
                hideModal(modal);
                resolve(true);
            });
        });
    }

    // Public API
    return {
        init,
        navigateTo,
        showScreen,
        showSubScreen,
        getCurrentScreen,
        goBack,
        updateHeader,
        updateTopBar,
        showModal,
        hideModal,
        showToast,
        showLoading,
        hideLoading,
        confirm,
        showEnergyRefillModal,
        showGemsShopModal,
        showGoldShopModal,
        renderActiveTeam,
        addCardToDeck,
        removeCardFromDeck,
        recalculateBattlePower,
        showCardDetailModal,
        showCardCollection,
        openDeckBuilder,
        showShopModal,
        performSummon,
        showSummonResults
    };
})();
