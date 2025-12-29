/**
 * Guild Module
 * Complete guild system with creation, roles, buildings, donations, and management
 */
const Guild = (function() {
    
    // ==========================================
    // GUILD CONFIGURATION
    // ==========================================
    
    const CONFIG = {
        createCost: 5000,
        maxMembers: 30,
        maxNameLength: 20,
        minNameLength: 3,
        donationCooldown: 24 * 60 * 60 * 1000, // 24 hours
        weeklyDistributionDay: 0, // Sunday
        passiveIncomeInterval: 60 * 60 * 1000, // 1 hour
        maxBuildingLevel: 10
    };

    const ROLES = {
        owner: { name: 'Owner', icon: '👑', permissions: ['all'] },
        general: { name: 'General', icon: '⭐', permissions: ['kick', 'accept', 'donate', 'chat'] },
        member: { name: 'Member', icon: '👤', permissions: ['donate', 'chat'] }
    };

    const BUILDINGS = {
        treasury: {
            id: 'treasury',
            name: 'Treasury',
            icon: '🏦',
            description: 'Increases guild vault capacity and passive income',
            baseCost: 1000,
            costMultiplier: 2,
            effect: { type: 'vault_capacity', baseValue: 10000, perLevel: 5000 },
            passiveIncome: { gold: 100 }
        },
        barracks: {
            id: 'barracks',
            name: 'Barracks',
            icon: '⚔️',
            description: 'Increases member limit and ATK bonus for all members',
            baseCost: 2000,
            costMultiplier: 2.5,
            effect: { type: 'member_limit', baseValue: 10, perLevel: 2 },
            memberBonus: { attack: 0.02 }
        },
        armory: {
            id: 'armory',
            name: 'Armory',
            icon: '🛡️',
            description: 'Provides DEF bonus for all guild members',
            baseCost: 2000,
            costMultiplier: 2.5,
            effect: { type: 'def_bonus', baseValue: 0.05, perLevel: 0.02 },
            memberBonus: { defense: 0.02 }
        },
        academy: {
            id: 'academy',
            name: 'Academy',
            icon: '📚',
            description: 'Increases EXP gain for all guild members',
            baseCost: 1500,
            costMultiplier: 2,
            effect: { type: 'exp_bonus', baseValue: 0.05, perLevel: 0.02 },
            memberBonus: { exp: 0.02 }
        },
        shrine: {
            id: 'shrine',
            name: 'Shrine',
            icon: '⛩️',
            description: 'Generates gems passively and increases donation rewards',
            baseCost: 5000,
            costMultiplier: 3,
            effect: { type: 'gem_generation', baseValue: 1, perLevel: 1 },
            passiveIncome: { gems: 1 }
        }
    };

    const DONATION_TIERS = [
        { gold: 1000, contribution: 10, reward: { gold: 100 } },
        { gold: 5000, contribution: 60, reward: { gold: 600 } },
        { gold: 10000, contribution: 130, reward: { gold: 1400 } },
        { gold: 50000, contribution: 700, reward: { gold: 8000, gems: 5 } },
        { gold: 100000, contribution: 1500, reward: { gold: 18000, gems: 15 } }
    ];

    // ==========================================
    // GUILD STATE
    // ==========================================
    
    let currentGuild = null;
    let guildModal = null;

    // Simulated guild database (in real game, this would be server-side)
    let guildsDatabase = [];

    // ==========================================
    // INITIALIZATION
    // ==========================================

    /**
     * Initialize guild module
     */
    function init() {
        loadGuildData();
        setupGuildEvents();
        generateSampleGuilds();
        checkPassiveIncome();
        checkWeeklyDistribution();
        console.log('[Guild] Module ready');
    }

    /**
     * Load guild data from GameState
     */
    function loadGuildData() {
        const guildState = GameState.get('guild');
        if (guildState && guildState.id) {
            currentGuild = loadGuildFromDatabase(guildState.id);
        }
    }

    /**
     * Load guild from simulated database
     */
    function loadGuildFromDatabase(guildId) {
        // In a real game, this would be an API call
        const guild = guildsDatabase.find(g => g.id === guildId);
        return guild || null;
    }

    /**
     * Generate sample guilds for browsing
     */
    function generateSampleGuilds() {
        if (guildsDatabase.length > 0) return;

        const guildNames = [
            'Dragon Knights', 'Shadow Legion', 'Phoenix Rising', 'Thunder Gods',
            'Dark Alliance', 'Holy Crusaders', 'Storm Breakers', 'Iron Wolves'
        ];

        const avatars = ['🐉', '👻', '🦅', '⚡', '🌙', '✨', '🌪️', '🐺'];

        guildNames.forEach((name, i) => {
            guildsDatabase.push(createGuildObject({
                name: name,
                avatar: avatars[i],
                memberCount: Utils.randomInt(5, 25),
                level: Utils.randomInt(1, 10),
                power: Utils.randomInt(50000, 500000),
                isOpen: Math.random() > 0.3
            }));
        });
    }

    /**
     * Create guild object structure
     */
    function createGuildObject(options = {}) {
        const now = Date.now();
        return {
            id: options.id || Utils.generateId(),
            name: options.name || 'New Guild',
            avatar: options.avatar || '🏰',
            description: options.description || 'A mighty guild!',
            level: options.level || 1,
            exp: options.exp || 0,
            expToNext: options.expToNext || 1000,
            
            // Leadership
            ownerId: options.ownerId || null,
            ownerName: options.ownerName || 'Unknown',
            
            // Members
            members: options.members || [],
            memberCount: options.memberCount || 1,
            maxMembers: options.maxMembers || CONFIG.maxMembers,
            
            // Resources
            vault: {
                gold: options.vaultGold || 0,
                gems: options.vaultGems || 0,
                maxGold: 50000,
                maxGems: 100
            },
            
            // Buildings
            buildings: options.buildings || {
                treasury: { level: 1, upgrading: false },
                barracks: { level: 0, upgrading: false },
                armory: { level: 0, upgrading: false },
                academy: { level: 0, upgrading: false },
                shrine: { level: 0, upgrading: false }
            },
            
            // Stats
            totalPower: options.power || 0,
            totalDonations: 0,
            weeklyDonations: 0,
            
            // Settings
            isOpen: options.isOpen !== undefined ? options.isOpen : true,
            minLevelToJoin: options.minLevel || 1,
            
            // Activity
            createdAt: options.createdAt || now,
            lastActive: now,
            
            // Logs
            activityLog: [],
            
            // Applications
            pendingApplications: []
        };
    }

    /**
     * Setup guild screen events
     */
    function setupGuildEvents() {
        const findGuildBtn = document.getElementById('btn-find-guild');
        const createGuildBtn = document.getElementById('btn-create-guild');

        if (findGuildBtn) {
            findGuildBtn.addEventListener('click', () => {
                showFindGuildModal();
                Utils.vibrate(20);
            });
        }

        if (createGuildBtn) {
            createGuildBtn.addEventListener('click', () => {
                showCreateGuildModal();
                Utils.vibrate(20);
            });
        }
    }

    // ==========================================
    // GUILD CREATION
    // ==========================================

    /**
     * Show create guild modal
     */
    function showCreateGuildModal() {
        const playerGold = GameState.get('resources.gold') || 0;
        const canAfford = playerGold >= CONFIG.createCost;

        const content = `
            <div class="guild-create-modal">
                <h2>🏰 Create Guild</h2>
                
                <div class="guild-create-form">
                    <div class="form-group">
                        <label>Guild Name</label>
                        <input type="text" id="guild-name-input" class="input" 
                               placeholder="Enter guild name" maxlength="${CONFIG.maxNameLength}">
                        <span class="input-hint">${CONFIG.minNameLength}-${CONFIG.maxNameLength} characters</span>
                    </div>
                    
                    <div class="form-group">
                        <label>Guild Avatar</label>
                        <div class="avatar-picker" id="avatar-picker">
                            ${['🏰', '⚔️', '🛡️', '🐉', '🦅', '🐺', '🦁', '🔥', '❄️', '⚡', '🌙', '☀️'].map((emoji, i) => `
                                <button class="avatar-option ${i === 0 ? 'selected' : ''}" data-avatar="${emoji}">${emoji}</button>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Description</label>
                        <textarea id="guild-desc-input" class="input" 
                                  placeholder="Describe your guild..." rows="2"></textarea>
                    </div>
                    
                    <div class="form-group">
                        <label>Membership</label>
                        <div class="membership-options">
                            <button class="membership-btn active" data-open="true">
                                🔓 Open (Anyone can join)
                            </button>
                            <button class="membership-btn" data-open="false">
                                🔒 Closed (Approval required)
                            </button>
                        </div>
                    </div>
                </div>
                
                <div class="guild-create-cost ${canAfford ? '' : 'cannot-afford'}">
                    <span class="cost-label">Creation Cost:</span>
                    <span class="cost-icon">💰</span>
                    <span class="cost-value">${Utils.formatNumber(CONFIG.createCost)}</span>
                    ${!canAfford ? '<span class="cost-warning">Not enough gold!</span>' : ''}
                </div>
                
                <div class="guild-create-actions">
                    <button class="btn btn-secondary" id="btn-cancel-create">Cancel</button>
                    <button class="btn btn-primary" id="btn-confirm-create" ${canAfford ? '' : 'disabled'}>
                        Create Guild
                    </button>
                </div>
            </div>
        `;

        guildModal = UI.showModal(content, { showClose: false });
        addGuildStyles();

        // Avatar selection
        const avatarPicker = guildModal.querySelector('#avatar-picker');
        avatarPicker.addEventListener('click', (e) => {
            if (e.target.classList.contains('avatar-option')) {
                avatarPicker.querySelectorAll('.avatar-option').forEach(btn => btn.classList.remove('selected'));
                e.target.classList.add('selected');
            }
        });

        // Membership selection
        const membershipBtns = guildModal.querySelectorAll('.membership-btn');
        membershipBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                membershipBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        // Cancel button
        guildModal.querySelector('#btn-cancel-create').addEventListener('click', () => {
            UI.hideModal(guildModal);
        });

        // Create button
        guildModal.querySelector('#btn-confirm-create').addEventListener('click', () => {
            createGuild();
        });
    }

    /**
     * Create new guild
     */
    function createGuild() {
        const nameInput = guildModal.querySelector('#guild-name-input');
        const descInput = guildModal.querySelector('#guild-desc-input');
        const selectedAvatar = guildModal.querySelector('.avatar-option.selected');
        const isOpen = guildModal.querySelector('.membership-btn.active').dataset.open === 'true';

        const name = nameInput.value.trim();
        const description = descInput.value.trim();
        const avatar = selectedAvatar ? selectedAvatar.dataset.avatar : '🏰';

        // Validate name
        if (name.length < CONFIG.minNameLength) {
            UI.showToast(`Name must be at least ${CONFIG.minNameLength} characters!`, 'error');
            return;
        }

        // Check gold
        const playerGold = GameState.get('resources.gold') || 0;
        if (playerGold < CONFIG.createCost) {
            UI.showToast('Not enough gold!', 'error');
            return;
        }

        // Deduct gold
        GameState.decrement('resources.gold', CONFIG.createCost);

        // Create guild
        const playerId = GameState.get('player.id');
        const playerName = GameState.get('player.name');
        const playerLevel = GameState.get('player.level');
        const playerAvatar = GameState.get('player.avatar');

        const newGuild = createGuildObject({
            name: name,
            avatar: avatar,
            description: description || 'A new guild ready for adventure!',
            ownerId: playerId,
            ownerName: playerName,
            isOpen: isOpen,
            members: [{
                id: playerId,
                name: playerName,
                avatar: playerAvatar,
                level: playerLevel,
                role: 'owner',
                contribution: 0,
                joinedAt: Date.now(),
                lastActive: Date.now(),
                weeklyDonation: 0
            }]
        });

        // Add to database
        guildsDatabase.push(newGuild);
        currentGuild = newGuild;

        // Update player guild state
        GameState.update('guild', {
            id: newGuild.id,
            name: newGuild.name,
            role: 'owner',
            contribution: 0,
            joinedAt: Date.now()
        });

        // Add to log
        addGuildLog(newGuild, 'create', `${playerName} created the guild`);

        UI.hideModal(guildModal);
        UI.showToast('Guild created successfully! 🎉', 'success');
        Utils.vibrate([50, 30, 50]);

        // Render guild screen
        renderGuildScreen();
    }

    // ==========================================
    // FIND & JOIN GUILD
    // ==========================================

    /**
     * Show find guild modal
     */
    function showFindGuildModal() {
        const content = `
            <div class="guild-find-modal">
                <h2>🔍 Find Guild</h2>
                
                <div class="guild-search">
                    <input type="text" id="guild-search-input" class="input" placeholder="Search guild name...">
                    <button class="btn btn-primary" id="btn-search-guild">Search</button>
                </div>
                
                <div class="guild-list" id="guild-list">
                    ${renderGuildList()}
                </div>
            </div>
        `;

        guildModal = UI.showModal(content, { showClose: true });
        addGuildStyles();

        // Search functionality
        const searchInput = guildModal.querySelector('#guild-search-input');
        const searchBtn = guildModal.querySelector('#btn-search-guild');

        searchBtn.addEventListener('click', () => {
            filterGuildList(searchInput.value);
        });

        searchInput.addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                filterGuildList(searchInput.value);
            }
        });

        // Join buttons
        setupJoinButtons();
    }

    /**
     * Render guild list
     */
    function renderGuildList(filter = '') {
        let guilds = guildsDatabase.filter(g => g.id !== currentGuild?.id);

        if (filter) {
            guilds = guilds.filter(g => g.name.toLowerCase().includes(filter.toLowerCase()));
        }

        if (guilds.length === 0) {
            return `<div class="guild-list-empty">No guilds found</div>`;
        }

        return guilds.map(guild => `
            <div class="guild-list-item" data-guild-id="${guild.id}">
                <div class="guild-list-avatar">${guild.avatar}</div>
                <div class="guild-list-info">
                    <div class="guild-list-name">${guild.name}</div>
                    <div class="guild-list-meta">
                        <span>Lv.${guild.level}</span>
                        <span>👥 ${guild.memberCount}/${guild.maxMembers}</span>
                        <span>⚔️ ${Utils.formatNumberShort(guild.totalPower)}</span>
                    </div>
                </div>
                <div class="guild-list-status">
                    ${guild.isOpen ? 
                        `<button class="btn btn-sm btn-primary guild-join-btn" data-guild-id="${guild.id}">Join</button>` :
                        `<button class="btn btn-sm btn-secondary guild-apply-btn" data-guild-id="${guild.id}">Apply</button>`
                    }
                </div>
            </div>
        `).join('');
    }

    /**
     * Filter guild list
     */
    function filterGuildList(filter) {
        const guildList = guildModal.querySelector('#guild-list');
        if (guildList) {
            guildList.innerHTML = renderGuildList(filter);
            setupJoinButtons();
        }
    }

    /**
     * Setup join/apply buttons
     */
    function setupJoinButtons() {
        guildModal.querySelectorAll('.guild-join-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const guildId = btn.dataset.guildId;
                joinGuild(guildId);
            });
        });

        guildModal.querySelectorAll('.guild-apply-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const guildId = btn.dataset.guildId;
                applyToGuild(guildId);
            });
        });
    }

    /**
     * Join an open guild
     */
    function joinGuild(guildId) {
        const guild = guildsDatabase.find(g => g.id === guildId);
        if (!guild) {
            UI.showToast('Guild not found!', 'error');
            return;
        }

        if (guild.memberCount >= guild.maxMembers) {
            UI.showToast('Guild is full!', 'error');
            return;
        }

        const playerId = GameState.get('player.id');
        const playerName = GameState.get('player.name');
        const playerLevel = GameState.get('player.level');
        const playerAvatar = GameState.get('player.avatar');

        // Add player to guild
        guild.members.push({
            id: playerId,
            name: playerName,
            avatar: playerAvatar,
            level: playerLevel,
            role: 'member',
            contribution: 0,
            joinedAt: Date.now(),
            lastActive: Date.now(),
            weeklyDonation: 0
        });
        guild.memberCount++;

        currentGuild = guild;

        // Update player state
        GameState.update('guild', {
            id: guild.id,
            name: guild.name,
            role: 'member',
            contribution: 0,
            joinedAt: Date.now()
        });

        addGuildLog(guild, 'join', `${playerName} joined the guild`);

        UI.hideModal(guildModal);
        UI.showToast(`Joined ${guild.name}! 🎉`, 'success');
        Utils.vibrate([50, 30, 50]);

        renderGuildScreen();
    }

    /**
     * Apply to a closed guild
     */
    function applyToGuild(guildId) {
        const guild = guildsDatabase.find(g => g.id === guildId);
        if (!guild) {
            UI.showToast('Guild not found!', 'error');
            return;
        }

        const playerId = GameState.get('player.id');
        const playerName = GameState.get('player.name');

        // Check if already applied
        if (guild.pendingApplications.some(a => a.playerId === playerId)) {
            UI.showToast('Already applied!', 'warning');
            return;
        }

        // Add application
        guild.pendingApplications.push({
            playerId: playerId,
            playerName: playerName,
            appliedAt: Date.now()
        });

        UI.showToast('Application sent!', 'success');
    }

    // ==========================================
    // GUILD SCREEN RENDERING
    // ==========================================

    /**
     * Render the guild screen
     */
    function renderGuildScreen() {
        const guildContent = document.getElementById('guild-content');
        if (!guildContent) return;

        if (!currentGuild) {
            // No guild - show join/create options
            guildContent.innerHTML = `
                <div class="no-guild">
                    <span class="no-guild-icon">🏰</span>
                    <p>You are not in a guild</p>
                    <button class="action-btn primary" id="btn-find-guild">Find Guild</button>
                    <button class="action-btn secondary" id="btn-create-guild">Create Guild</button>
                </div>
            `;
            setupGuildEvents();
            return;
        }

        const playerRole = GameState.get('guild.role') || 'member';
        const isOwner = playerRole === 'owner';
        const isGeneral = playerRole === 'general' || isOwner;

        guildContent.innerHTML = `
            <div class="guild-main">
                <!-- Guild Header -->
                <div class="guild-header-card">
                    <div class="guild-avatar-large">${currentGuild.avatar}</div>
                    <div class="guild-header-info">
                        <div class="guild-name-display">${currentGuild.name}</div>
                        <div class="guild-level">Level ${currentGuild.level}</div>
                        <div class="guild-exp-bar">
                            <div class="guild-exp-fill" style="width: ${(currentGuild.exp / currentGuild.expToNext) * 100}%"></div>
                            <span class="guild-exp-text">${currentGuild.exp} / ${currentGuild.expToNext}</span>
                        </div>
                    </div>
                    ${isOwner ? '<button class="guild-settings-btn" id="btn-guild-settings">⚙️</button>' : ''}
                </div>

                <!-- Guild Stats -->
                <div class="guild-stats-row">
                    <div class="guild-stat">
                        <span class="guild-stat-icon">👥</span>
                        <span class="guild-stat-value">${currentGuild.memberCount}/${currentGuild.maxMembers}</span>
                        <span class="guild-stat-label">Members</span>
                    </div>
                    <div class="guild-stat">
                        <span class="guild-stat-icon">⚔️</span>
                        <span class="guild-stat-value">${Utils.formatNumberShort(currentGuild.totalPower)}</span>
                        <span class="guild-stat-label">Power</span>
                    </div>
                    <div class="guild-stat">
                        <span class="guild-stat-icon">💰</span>
                        <span class="guild-stat-value">${Utils.formatNumberShort(currentGuild.vault.gold)}</span>
                        <span class="guild-stat-label">Vault</span>
                    </div>
                </div>

                <!-- Guild Tabs -->
                <div class="guild-tabs">
                    <button class="guild-tab active" data-tab="buildings">🏗️ Buildings</button>
                    <button class="guild-tab" data-tab="members">👥 Members</button>
                    <button class="guild-tab" data-tab="donate">💰 Donate</button>
                    <button class="guild-tab" data-tab="log">📜 Log</button>
                </div>

                <!-- Tab Content -->
                <div class="guild-tab-content" id="guild-tab-content">
                    ${renderBuildingsTab()}
                </div>

                <!-- Leave Guild Button -->
                <div class="guild-footer">
                    <button class="btn btn-danger btn-sm" id="btn-leave-guild">
                        ${isOwner ? '🗑️ Disband Guild' : '🚪 Leave Guild'}
                    </button>
                </div>
            </div>
        `;

        addGuildStyles();
        setupGuildScreenEvents(isOwner, isGeneral);
    }

    /**
     * Setup guild screen events
     */
    function setupGuildScreenEvents(isOwner, isGeneral) {
        // Tab switching
        const tabs = document.querySelectorAll('.guild-tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                const tabName = tab.dataset.tab;
                const tabContent = document.getElementById('guild-tab-content');
                
                switch (tabName) {
                    case 'buildings':
                        tabContent.innerHTML = renderBuildingsTab();
                        setupBuildingEvents();
                        break;
                    case 'members':
                        tabContent.innerHTML = renderMembersTab(isOwner, isGeneral);
                        setupMemberEvents(isOwner, isGeneral);
                        break;
                    case 'donate':
                        tabContent.innerHTML = renderDonateTab();
                        setupDonateEvents();
                        break;
                    case 'log':
                        tabContent.innerHTML = renderLogTab();
                        break;
                }
            });
        });

        // Settings button
        const settingsBtn = document.getElementById('btn-guild-settings');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                showGuildSettingsModal();
            });
        }

        // Leave/Disband button
        const leaveBtn = document.getElementById('btn-leave-guild');
        if (leaveBtn) {
            leaveBtn.addEventListener('click', () => {
                if (isOwner) {
                    disbandGuild();
                } else {
                    leaveGuild();
                }
            });
        }

        // Initial setup for buildings tab
        setupBuildingEvents();
    }

    // ==========================================
    // BUILDINGS TAB
    // ==========================================

    /**
     * Render buildings tab
     */
    function renderBuildingsTab() {
        return `
            <div class="guild-buildings">
                ${Object.entries(BUILDINGS).map(([id, building]) => {
                    const currentLevel = currentGuild.buildings[id]?.level || 0;
                    const isMaxLevel = currentLevel >= CONFIG.maxBuildingLevel;
                    const upgradeCost = calculateUpgradeCost(building, currentLevel);
                    const canAfford = currentGuild.vault.gold >= upgradeCost;
                    const effect = calculateBuildingEffect(building, currentLevel);

                    return `
                        <div class="guild-building ${currentLevel === 0 ? 'locked' : ''}">
                            <div class="building-icon">${building.icon}</div>
                            <div class="building-info">
                                <div class="building-name">${building.name}</div>
                                <div class="building-level">Level ${currentLevel}/${CONFIG.maxBuildingLevel}</div>
                                <div class="building-effect">${effect}</div>
                            </div>
                            <div class="building-action">
                                ${isMaxLevel ? 
                                    '<span class="building-maxed">MAX</span>' :
                                    `<button class="btn btn-sm ${canAfford ? 'btn-primary' : 'btn-secondary'}" 
                                             data-building="${id}" ${canAfford ? '' : 'disabled'}>
                                        ${currentLevel === 0 ? 'Build' : 'Upgrade'}<br>
                                        <span class="upgrade-cost">💰${Utils.formatNumberShort(upgradeCost)}</span>
                                    </button>`
                                }
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
            
            <div class="guild-passive-income">
                <div class="passive-title">⏰ Passive Income (per hour)</div>
                <div class="passive-values">
                    <span>💰 ${calculateTotalPassiveIncome().gold}/hr</span>
                    <span>💎 ${calculateTotalPassiveIncome().gems}/hr</span>
                </div>
            </div>
        `;
    }

    /**
     * Calculate building upgrade cost
     */
    function calculateUpgradeCost(building, currentLevel) {
        return Math.floor(building.baseCost * Math.pow(building.costMultiplier, currentLevel));
    }

    /**
     * Calculate building effect text
     */
    function calculateBuildingEffect(building, level) {
        if (level === 0) return building.description;
        
        const effect = building.effect;
        const value = effect.baseValue + (effect.perLevel * level);
        
        switch (effect.type) {
            case 'vault_capacity':
                return `Vault: ${Utils.formatNumberShort(value)} max`;
            case 'member_limit':
                return `Members: +${value} slots`;
            case 'def_bonus':
            case 'exp_bonus':
                return `+${Math.floor(value * 100)}% ${effect.type.replace('_bonus', '').toUpperCase()}`;
            case 'gem_generation':
                return `+${value} 💎/hour`;
            default:
                return building.description;
        }
    }

    /**
     * Calculate total passive income
     */
    function calculateTotalPassiveIncome() {
        let gold = 0;
        let gems = 0;

        Object.entries(BUILDINGS).forEach(([id, building]) => {
            const level = currentGuild.buildings[id]?.level || 0;
            if (level > 0 && building.passiveIncome) {
                gold += (building.passiveIncome.gold || 0) * level;
                gems += (building.passiveIncome.gems || 0) * level;
            }
        });

        return { gold, gems };
    }

    /**
     * Setup building events
     */
    function setupBuildingEvents() {
        document.querySelectorAll('.guild-building button').forEach(btn => {
            btn.addEventListener('click', () => {
                const buildingId = btn.dataset.building;
                upgradeBuilding(buildingId);
            });
        });
    }

    /**
     * Upgrade a building
     */
    function upgradeBuilding(buildingId) {
        const building = BUILDINGS[buildingId];
        const currentLevel = currentGuild.buildings[buildingId]?.level || 0;
        const cost = calculateUpgradeCost(building, currentLevel);

        if (currentGuild.vault.gold < cost) {
            UI.showToast('Not enough gold in vault!', 'error');
            return;
        }

        if (currentLevel >= CONFIG.maxBuildingLevel) {
            UI.showToast('Building is at max level!', 'warning');
            return;
        }

        // Deduct from vault
        currentGuild.vault.gold -= cost;
        currentGuild.buildings[buildingId].level = currentLevel + 1;

        // Update max members if barracks
        if (buildingId === 'barracks') {
            currentGuild.maxMembers = CONFIG.maxMembers + 
                (BUILDINGS.barracks.effect.perLevel * currentGuild.buildings.barracks.level);
        }

        // Update vault capacity if treasury
        if (buildingId === 'treasury') {
            const treasuryEffect = BUILDINGS.treasury.effect;
            currentGuild.vault.maxGold = treasuryEffect.baseValue + 
                (treasuryEffect.perLevel * currentGuild.buildings.treasury.level);
        }

        // Add guild exp
        currentGuild.exp += cost / 10;
        checkGuildLevelUp();

        // Log
        const playerName = GameState.get('player.name');
        addGuildLog(currentGuild, 'upgrade', `${playerName} upgraded ${building.name} to Lv.${currentLevel + 1}`);

        UI.showToast(`${building.name} upgraded to Level ${currentLevel + 1}!`, 'success');
        Utils.vibrate([30, 20, 30]);

        // Re-render buildings
        document.getElementById('guild-tab-content').innerHTML = renderBuildingsTab();
        setupBuildingEvents();
        
        // Update stats display
        renderGuildScreen();
    }

    // ==========================================
    // MEMBERS TAB
    // ==========================================

    /**
     * Render members tab
     */
    function renderMembersTab(isOwner, isGeneral) {
        const playerId = GameState.get('player.id');
        
        // Sort: owner first, then generals, then by contribution
        const sortedMembers = [...currentGuild.members].sort((a, b) => {
            const roleOrder = { owner: 0, general: 1, member: 2 };
            const roleDiff = roleOrder[a.role] - roleOrder[b.role];
            if (roleDiff !== 0) return roleDiff;
            return b.contribution - a.contribution;
        });

        return `
            <div class="guild-members-list">
                ${sortedMembers.map(member => {
                    const roleInfo = ROLES[member.role];
                    const isMe = member.id === playerId;
                    const canManage = (isOwner || (isGeneral && member.role === 'member')) && !isMe;

                    return `
                        <div class="guild-member ${isMe ? 'is-me' : ''}" data-member-id="${member.id}">
                            <div class="member-avatar">${member.avatar}</div>
                            <div class="member-info">
                                <div class="member-name">
                                    <span class="role-icon">${roleInfo.icon}</span>
                                    ${member.name}
                                    ${isMe ? '<span class="me-tag">(You)</span>' : ''}
                                </div>
                                <div class="member-meta">
                                    <span>Lv.${member.level}</span>
                                    <span>📊 ${Utils.formatNumber(member.contribution)} CP</span>
                                </div>
                            </div>
                            ${canManage ? `
                                <div class="member-actions">
                                    ${isOwner && member.role === 'member' ? 
                                        `<button class="btn btn-sm btn-secondary" data-action="promote" data-member-id="${member.id}">⬆️</button>` : ''}
                                    ${isOwner && member.role === 'general' ? 
                                        `<button class="btn btn-sm btn-secondary" data-action="demote" data-member-id="${member.id}">⬇️</button>` : ''}
                                    <button class="btn btn-sm btn-danger" data-action="kick" data-member-id="${member.id}">🚫</button>
                                </div>
                            ` : ''}
                        </div>
                    `;
                }).join('')}
            </div>
            
            ${currentGuild.pendingApplications.length > 0 && isGeneral ? `
                <div class="guild-applications">
                    <h3>📨 Pending Applications (${currentGuild.pendingApplications.length})</h3>
                    ${currentGuild.pendingApplications.map(app => `
                        <div class="application-item" data-player-id="${app.playerId}">
                            <span class="app-name">${app.playerName}</span>
                            <span class="app-time">${Utils.timeAgo(app.appliedAt)}</span>
                            <button class="btn btn-sm btn-primary" data-action="accept" data-player-id="${app.playerId}">✓</button>
                            <button class="btn btn-sm btn-danger" data-action="reject" data-player-id="${app.playerId}">✕</button>
                        </div>
                    `).join('')}
                </div>
            ` : ''}
        `;
    }

    /**
     * Setup member management events
     */
    function setupMemberEvents(isOwner, isGeneral) {
        // Promote
        document.querySelectorAll('[data-action="promote"]').forEach(btn => {
            btn.addEventListener('click', () => promoteMember(btn.dataset.memberId));
        });

        // Demote
        document.querySelectorAll('[data-action="demote"]').forEach(btn => {
            btn.addEventListener('click', () => demoteMember(btn.dataset.memberId));
        });

        // Kick
        document.querySelectorAll('[data-action="kick"]').forEach(btn => {
            btn.addEventListener('click', () => kickMember(btn.dataset.memberId));
        });

        // Accept application
        document.querySelectorAll('[data-action="accept"]').forEach(btn => {
            btn.addEventListener('click', () => acceptApplication(btn.dataset.playerId));
        });

        // Reject application
        document.querySelectorAll('[data-action="reject"]').forEach(btn => {
            btn.addEventListener('click', () => rejectApplication(btn.dataset.playerId));
        });
    }

    /**
     * Promote member to General
     */
    function promoteMember(memberId) {
        const member = currentGuild.members.find(m => m.id === memberId);
        if (!member) return;

        member.role = 'general';
        addGuildLog(currentGuild, 'promote', `${member.name} was promoted to General`);
        UI.showToast(`${member.name} promoted to General!`, 'success');
        
        document.getElementById('guild-tab-content').innerHTML = renderMembersTab(true, true);
        setupMemberEvents(true, true);
    }

    /**
     * Demote general to Member
     */
    function demoteMember(memberId) {
        const member = currentGuild.members.find(m => m.id === memberId);
        if (!member) return;

        member.role = 'member';
        addGuildLog(currentGuild, 'demote', `${member.name} was demoted to Member`);
        UI.showToast(`${member.name} demoted to Member`, 'info');
        
        document.getElementById('guild-tab-content').innerHTML = renderMembersTab(true, true);
        setupMemberEvents(true, true);
    }

    /**
     * Kick member from guild
     */
    function kickMember(memberId) {
        const memberIndex = currentGuild.members.findIndex(m => m.id === memberId);
        if (memberIndex === -1) return;

        const member = currentGuild.members[memberIndex];
        currentGuild.members.splice(memberIndex, 1);
        currentGuild.memberCount--;

        addGuildLog(currentGuild, 'kick', `${member.name} was kicked from the guild`);
        UI.showToast(`${member.name} has been kicked`, 'info');

        const isOwner = GameState.get('guild.role') === 'owner';
        document.getElementById('guild-tab-content').innerHTML = renderMembersTab(isOwner, true);
        setupMemberEvents(isOwner, true);
        renderGuildScreen();
    }

    /**
     * Accept application
     */
    function acceptApplication(playerId) {
        const appIndex = currentGuild.pendingApplications.findIndex(a => a.playerId === playerId);
        if (appIndex === -1) return;

        const app = currentGuild.pendingApplications[appIndex];
        
        // Add as member (simulated - in real game would notify the player)
        currentGuild.members.push({
            id: app.playerId,
            name: app.playerName,
            avatar: '👤',
            level: 1,
            role: 'member',
            contribution: 0,
            joinedAt: Date.now(),
            lastActive: Date.now(),
            weeklyDonation: 0
        });
        currentGuild.memberCount++;
        currentGuild.pendingApplications.splice(appIndex, 1);

        addGuildLog(currentGuild, 'accept', `${app.playerName}'s application was accepted`);
        UI.showToast(`${app.playerName} has joined the guild!`, 'success');

        const isOwner = GameState.get('guild.role') === 'owner';
        document.getElementById('guild-tab-content').innerHTML = renderMembersTab(isOwner, true);
        setupMemberEvents(isOwner, true);
        renderGuildScreen();
    }

    /**
     * Reject application
     */
    function rejectApplication(playerId) {
        const appIndex = currentGuild.pendingApplications.findIndex(a => a.playerId === playerId);
        if (appIndex === -1) return;

        currentGuild.pendingApplications.splice(appIndex, 1);
        UI.showToast('Application rejected', 'info');

        const isOwner = GameState.get('guild.role') === 'owner';
        document.getElementById('guild-tab-content').innerHTML = renderMembersTab(isOwner, true);
        setupMemberEvents(isOwner, true);
    }

    // ==========================================
    // DONATE TAB
    // ==========================================

    /**
     * Render donate tab
     */
    function renderDonateTab() {
        const playerGold = GameState.get('resources.gold') || 0;
        const playerContribution = GameState.get('guild.contribution') || 0;
        const lastDonation = GameState.get('guild.lastDonation');
        const canDonate = !lastDonation || (Date.now() - lastDonation) >= CONFIG.donationCooldown;
        const timeUntilDonate = lastDonation ? 
            Math.max(0, CONFIG.donationCooldown - (Date.now() - lastDonation)) : 0;

        return `
            <div class="guild-donate">
                <div class="donate-header">
                    <div class="your-contribution">
                        <span class="contrib-label">Your Contribution</span>
                        <span class="contrib-value">📊 ${Utils.formatNumber(playerContribution)} CP</span>
                    </div>
                    <div class="vault-status">
                        <span class="vault-label">Guild Vault</span>
                        <span class="vault-value">💰 ${Utils.formatNumber(currentGuild.vault.gold)} / ${Utils.formatNumber(currentGuild.vault.maxGold)}</span>
                    </div>
                </div>

                ${!canDonate ? `
                    <div class="donate-cooldown">
                        <span class="cooldown-icon">⏰</span>
                        <span class="cooldown-text">Next donation in: ${Utils.formatTime(timeUntilDonate / 1000)}</span>
                    </div>
                ` : ''}

                <div class="donate-tiers">
                    ${DONATION_TIERS.map((tier, i) => {
                        const canAfford = playerGold >= tier.gold;
                        const vaultSpace = currentGuild.vault.maxGold - currentGuild.vault.gold;
                        const canFit = vaultSpace >= tier.gold;

                        return `
                            <div class="donate-tier ${canAfford && canDonate && canFit ? '' : 'disabled'}">
                                <div class="tier-donate-amount">
                                    <span class="tier-icon">💰</span>
                                    <span class="tier-value">${Utils.formatNumber(tier.gold)}</span>
                                </div>
                                <div class="tier-rewards">
                                    <span class="tier-cp">+${tier.contribution} CP</span>
                                    <span class="tier-reward">
                                        ${tier.reward.gold ? `💰${Utils.formatNumberShort(tier.reward.gold)}` : ''}
                                        ${tier.reward.gems ? `💎${tier.reward.gems}` : ''}
                                    </span>
                                </div>
                                <button class="btn btn-sm ${canAfford && canDonate && canFit ? 'btn-primary' : 'btn-secondary'}" 
                                        data-tier="${i}" ${canAfford && canDonate && canFit ? '' : 'disabled'}>
                                    Donate
                                </button>
                            </div>
                        `;
                    }).join('')}
                </div>

                <div class="donate-info">
                    <p>💡 Donations add gold to the guild vault for upgrades.</p>
                    <p>💡 You receive rewards and contribution points in return.</p>
                    <p>💡 Contribution points determine weekly reward distribution.</p>
                </div>
            </div>
        `;
    }

    /**
     * Setup donate events
     */
    function setupDonateEvents() {
        document.querySelectorAll('.donate-tier button').forEach(btn => {
            btn.addEventListener('click', () => {
                const tierIndex = parseInt(btn.dataset.tier);
                makeDonation(tierIndex);
            });
        });
    }

    /**
     * Make a donation
     */
    function makeDonation(tierIndex) {
        const tier = DONATION_TIERS[tierIndex];
        if (!tier) return;

        const playerGold = GameState.get('resources.gold') || 0;
        if (playerGold < tier.gold) {
            UI.showToast('Not enough gold!', 'error');
            return;
        }

        // Check vault capacity
        const vaultSpace = currentGuild.vault.maxGold - currentGuild.vault.gold;
        if (vaultSpace < tier.gold) {
            UI.showToast('Guild vault is full!', 'error');
            return;
        }

        // Deduct player gold
        GameState.decrement('resources.gold', tier.gold);

        // Add to vault
        currentGuild.vault.gold += tier.gold;
        currentGuild.totalDonations += tier.gold;
        currentGuild.weeklyDonations += tier.gold;

        // Add contribution points
        const currentContrib = GameState.get('guild.contribution') || 0;
        GameState.set('guild.contribution', currentContrib + tier.contribution);

        // Update member contribution
        const playerId = GameState.get('player.id');
        const member = currentGuild.members.find(m => m.id === playerId);
        if (member) {
            member.contribution += tier.contribution;
            member.weeklyDonation += tier.gold;
        }

        // Set donation cooldown
        GameState.set('guild.lastDonation', Date.now());

        // Give rewards
        if (tier.reward.gold) {
            GameState.increment('resources.gold', tier.reward.gold);
        }
        if (tier.reward.gems) {
            GameState.increment('resources.gems', tier.reward.gems);
        }

        // Add guild exp
        currentGuild.exp += tier.contribution;
        checkGuildLevelUp();

        // Log
        const playerName = GameState.get('player.name');
        addGuildLog(currentGuild, 'donate', `${playerName} donated ${Utils.formatNumber(tier.gold)} gold`);

        UI.showToast(`Donated ${Utils.formatNumber(tier.gold)} gold! +${tier.contribution} CP`, 'success');
        Utils.vibrate([30, 20, 30]);

        // Re-render
        document.getElementById('guild-tab-content').innerHTML = renderDonateTab();
        setupDonateEvents();
        renderGuildScreen();
    }

    // ==========================================
    // LOG TAB
    // ==========================================

    /**
     * Render log tab
     */
    function renderLogTab() {
        const logs = currentGuild.activityLog.slice(0, 50); // Last 50 entries

        if (logs.length === 0) {
            return `<div class="guild-log-empty">No activity yet</div>`;
        }

        return `
            <div class="guild-log-list">
                ${logs.map(log => `
                    <div class="guild-log-entry ${log.type}">
                        <span class="log-icon">${getLogIcon(log.type)}</span>
                        <span class="log-message">${log.message}</span>
                        <span class="log-time">${Utils.timeAgo(log.timestamp)}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Get icon for log type
     */
    function getLogIcon(type) {
        const icons = {
            create: '🏰',
            join: '📥',
            leave: '📤',
            kick: '🚫',
            promote: '⬆️',
            demote: '⬇️',
            donate: '💰',
            upgrade: '🏗️',
            accept: '✅',
            distribute: '🎁'
        };
        return icons[type] || '📝';
    }

    /**
     * Add log entry
     */
    function addGuildLog(guild, type, message) {
        guild.activityLog.unshift({
            type: type,
            message: message,
            timestamp: Date.now()
        });

        // Keep only last 100 entries
        if (guild.activityLog.length > 100) {
            guild.activityLog = guild.activityLog.slice(0, 100);
        }
    }

    // ==========================================
    // GUILD MANAGEMENT
    // ==========================================

    /**
     * Leave guild
     */
    function leaveGuild() {
        UI.confirm('Are you sure you want to leave this guild?').then(confirmed => {
            if (!confirmed) return;

            const playerId = GameState.get('player.id');
            const playerName = GameState.get('player.name');

            // Remove from members
            const memberIndex = currentGuild.members.findIndex(m => m.id === playerId);
            if (memberIndex > -1) {
                currentGuild.members.splice(memberIndex, 1);
                currentGuild.memberCount--;
            }

            addGuildLog(currentGuild, 'leave', `${playerName} left the guild`);

            // Clear player guild state
            GameState.set('guild', {
                id: null,
                name: null,
                role: null,
                contribution: 0,
                joinedAt: null
            });

            currentGuild = null;
            UI.showToast('You left the guild', 'info');
            renderGuildScreen();
        });
    }

    /**
     * Disband guild (owner only)
     */
    function disbandGuild() {
        UI.confirm('Are you sure you want to DISBAND this guild? This cannot be undone!').then(confirmed => {
            if (!confirmed) return;

            // Remove from database
            const guildIndex = guildsDatabase.findIndex(g => g.id === currentGuild.id);
            if (guildIndex > -1) {
                guildsDatabase.splice(guildIndex, 1);
            }

            // Clear player guild state
            GameState.set('guild', {
                id: null,
                name: null,
                role: null,
                contribution: 0,
                joinedAt: null
            });

            currentGuild = null;
            UI.showToast('Guild has been disbanded', 'info');
            renderGuildScreen();
        });
    }

    /**
     * Show guild settings modal (owner only)
     */
    function showGuildSettingsModal() {
        const content = `
            <div class="guild-settings-modal">
                <h2>⚙️ Guild Settings</h2>
                
                <div class="form-group">
                    <label>Guild Description</label>
                    <textarea id="guild-desc-edit" class="input" rows="3">${currentGuild.description}</textarea>
                </div>
                
                <div class="form-group">
                    <label>Membership</label>
                    <div class="membership-options">
                        <button class="membership-btn ${currentGuild.isOpen ? 'active' : ''}" data-open="true">
                            🔓 Open
                        </button>
                        <button class="membership-btn ${!currentGuild.isOpen ? 'active' : ''}" data-open="false">
                            🔒 Closed
                        </button>
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Minimum Level to Join</label>
                    <input type="number" id="guild-min-level" class="input" 
                           value="${currentGuild.minLevelToJoin}" min="1" max="100">
                </div>
                
                <div class="guild-settings-actions">
                    <button class="btn btn-secondary" id="btn-settings-cancel">Cancel</button>
                    <button class="btn btn-primary" id="btn-settings-save">Save</button>
                </div>
            </div>
        `;

        const modal = UI.showModal(content, { showClose: false });
        addGuildStyles();

        // Membership toggle
        modal.querySelectorAll('.membership-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.querySelectorAll('.membership-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        // Cancel
        modal.querySelector('#btn-settings-cancel').addEventListener('click', () => {
            UI.hideModal(modal);
        });

        // Save
        modal.querySelector('#btn-settings-save').addEventListener('click', () => {
            const desc = modal.querySelector('#guild-desc-edit').value.trim();
            const isOpen = modal.querySelector('.membership-btn.active').dataset.open === 'true';
            const minLevel = parseInt(modal.querySelector('#guild-min-level').value) || 1;

            currentGuild.description = desc;
            currentGuild.isOpen = isOpen;
            currentGuild.minLevelToJoin = Math.max(1, Math.min(100, minLevel));

            UI.hideModal(modal);
            UI.showToast('Settings saved!', 'success');
        });
    }

    // ==========================================
    // PASSIVE SYSTEMS
    // ==========================================

    /**
     * Check and apply passive income
     */
    function checkPassiveIncome() {
        if (!currentGuild) return;

        const lastIncome = GameState.get('guild.lastPassiveIncome') || Date.now();
        const timePassed = Date.now() - lastIncome;
        const intervals = Math.floor(timePassed / CONFIG.passiveIncomeInterval);

        if (intervals > 0) {
            const income = calculateTotalPassiveIncome();
            const goldGain = income.gold * intervals;
            const gemGain = income.gems * intervals;

            if (goldGain > 0) {
                currentGuild.vault.gold = Math.min(
                    currentGuild.vault.gold + goldGain,
                    currentGuild.vault.maxGold
                );
            }

            if (gemGain > 0) {
                currentGuild.vault.gems = Math.min(
                    currentGuild.vault.gems + gemGain,
                    currentGuild.vault.maxGems
                );
            }

            GameState.set('guild.lastPassiveIncome', Date.now());
        }

        // Schedule next check
        setTimeout(checkPassiveIncome, CONFIG.passiveIncomeInterval);
    }

    /**
     * Check weekly distribution
     */
    function checkWeeklyDistribution() {
        if (!currentGuild) return;

        const lastDistribution = GameState.get('guild.lastDistribution');
        const now = new Date();
        
        // Check if it's distribution day (Sunday) and hasn't been done this week
        if (now.getDay() === CONFIG.weeklyDistributionDay) {
            const weekStart = new Date(now);
            weekStart.setDate(weekStart.getDate() - weekStart.getDay());
            weekStart.setHours(0, 0, 0, 0);

            if (!lastDistribution || lastDistribution < weekStart.getTime()) {
                performWeeklyDistribution();
            }
        }

        // Check again tomorrow
        setTimeout(checkWeeklyDistribution, 24 * 60 * 60 * 1000);
    }

    /**
     * Perform weekly distribution
     */
    function performWeeklyDistribution() {
        if (!currentGuild) return;

        const totalContribution = currentGuild.members.reduce((sum, m) => sum + m.weeklyDonation, 0);
        if (totalContribution === 0) return;

        // Distribute 10% of vault as rewards
        const goldPool = Math.floor(currentGuild.vault.gold * 0.1);
        const gemPool = Math.floor(currentGuild.vault.gems * 0.1);

        currentGuild.members.forEach(member => {
            const share = member.weeklyDonation / totalContribution;
            const goldShare = Math.floor(goldPool * share);
            const gemShare = Math.floor(gemPool * share);

            // If this is the player, give rewards directly
            if (member.id === GameState.get('player.id')) {
                if (goldShare > 0) {
                    GameState.increment('resources.gold', goldShare);
                }
                if (gemShare > 0) {
                    GameState.increment('resources.gems', gemShare);
                }
            }

            // Reset weekly donation
            member.weeklyDonation = 0;
        });

        // Deduct from vault
        currentGuild.vault.gold -= goldPool;
        currentGuild.vault.gems -= gemPool;
        currentGuild.weeklyDonations = 0;

        addGuildLog(currentGuild, 'distribute', 'Weekly rewards have been distributed');
        GameState.set('guild.lastDistribution', Date.now());
    }

    /**
     * Check guild level up
     */
    function checkGuildLevelUp() {
        while (currentGuild.exp >= currentGuild.expToNext && currentGuild.level < 50) {
            currentGuild.exp -= currentGuild.expToNext;
            currentGuild.level++;
            currentGuild.expToNext = Math.floor(currentGuild.expToNext * 1.5);

            addGuildLog(currentGuild, 'levelup', `Guild reached Level ${currentGuild.level}!`);
        }
    }

    /**
     * Get guild member bonuses
     */
    function getMemberBonuses() {
        if (!currentGuild) return { attack: 0, defense: 0, exp: 0 };

        let bonuses = { attack: 0, defense: 0, exp: 0 };

        Object.entries(BUILDINGS).forEach(([id, building]) => {
            const level = currentGuild.buildings[id]?.level || 0;
            if (level > 0 && building.memberBonus) {
                Object.entries(building.memberBonus).forEach(([stat, value]) => {
                    bonuses[stat] = (bonuses[stat] || 0) + (value * level);
                });
            }
        });

        return bonuses;
    }

    // ==========================================
    // STYLES
    // ==========================================

    /**
     * Add guild-specific styles
     */
    function addGuildStyles() {
        if (document.getElementById('guild-styles')) return;

        const style = document.createElement('style');
        style.id = 'guild-styles';
        style.textContent = `
            /* Guild Create Modal */
            .guild-create-modal h2,
            .guild-find-modal h2,
            .guild-settings-modal h2 {
                color: #ffd700;
                text-align: center;
                margin-bottom: 16px;
            }
            .guild-create-form {
                display: flex;
                flex-direction: column;
                gap: 16px;
            }
            .form-group {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .form-group label {
                font-size: 13px;
                color: #a0a0a0;
            }
            .input-hint {
                font-size: 10px;
                color: #606080;
            }
            .avatar-picker {
                display: grid;
                grid-template-columns: repeat(6, 1fr);
                gap: 8px;
            }
            .avatar-option {
                width: 40px;
                height: 40px;
                font-size: 24px;
                background: rgba(0,0,0,0.3);
                border: 2px solid #5d3b8e;
                border-radius: 8px;
                cursor: pointer;
                transition: all 0.2s ease;
            }
            .avatar-option.selected {
                border-color: #ffd700;
                background: rgba(255,215,0,0.2);
            }
            .membership-options {
                display: flex;
                gap: 8px;
            }
            .membership-btn {
                flex: 1;
                padding: 10px;
                background: rgba(0,0,0,0.3);
                border: 2px solid #5d3b8e;
                border-radius: 8px;
                color: #a0a0a0;
                font-size: 11px;
                cursor: pointer;
            }
            .membership-btn.active {
                border-color: #6b3fa0;
                background: rgba(107,63,160,0.3);
                color: #fff;
            }
            .guild-create-cost {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                padding: 12px;
                background: rgba(0,0,0,0.3);
                border-radius: 8px;
                margin: 16px 0;
            }
            .guild-create-cost.cannot-afford {
                color: #ef4444;
            }
            .cost-value {
                font-weight: bold;
                color: #fbbf24;
            }
            .cost-warning {
                font-size: 11px;
                margin-left: 8px;
            }
            .guild-create-actions,
            .guild-settings-actions {
                display: flex;
                gap: 8px;
            }
            .guild-create-actions .btn,
            .guild-settings-actions .btn {
                flex: 1;
            }

            /* Guild Find Modal */
            .guild-search {
                display: flex;
                gap: 8px;
                margin-bottom: 16px;
            }
            .guild-search .input {
                flex: 1;
            }
            .guild-list {
                display: flex;
                flex-direction: column;
                gap: 8px;
                max-height: 300px;
                overflow-y: auto;
            }
            .guild-list-empty {
                text-align: center;
                padding: 40px;
                color: #606080;
            }
            .guild-list-item {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 12px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border: 1px solid #5d3b8e;
                border-radius: 10px;
            }
            .guild-list-avatar {
                font-size: 32px;
            }
            .guild-list-info {
                flex: 1;
            }
            .guild-list-name {
                font-size: 14px;
                font-weight: bold;
                color: #ffd700;
            }
            .guild-list-meta {
                display: flex;
                gap: 8px;
                font-size: 11px;
                color: #a0a0a0;
            }

            /* Guild Main Screen */
            .guild-main {
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            .guild-header-card {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 16px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border: 2px solid #6b3fa0;
                border-radius: 12px;
                position: relative;
            }
            .guild-avatar-large {
                font-size: 48px;
            }
            .guild-header-info {
                flex: 1;
            }
            .guild-name-display {
                font-size: 18px;
                font-weight: bold;
                color: #ffd700;
            }
            .guild-level {
                font-size: 12px;
                color: #a0a0a0;
                margin-bottom: 6px;
            }
            .guild-exp-bar {
                height: 14px;
                background: rgba(0,0,0,0.5);
                border-radius: 7px;
                position: relative;
                overflow: hidden;
            }
            .guild-exp-fill {
                height: 100%;
                background: linear-gradient(90deg, #6b3fa0 0%, #8b5fc0 100%);
                border-radius: 7px;
            }
            .guild-exp-text {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                font-size: 9px;
                font-weight: bold;
                color: #fff;
            }
            .guild-settings-btn {
                position: absolute;
                top: 8px;
                right: 8px;
                background: rgba(0,0,0,0.3);
                border: none;
                font-size: 20px;
                cursor: pointer;
            }
            .guild-stats-row {
                display: flex;
                justify-content: space-around;
                padding: 12px;
                background: rgba(0,0,0,0.3);
                border-radius: 10px;
            }
            .guild-stat {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 2px;
            }
            .guild-stat-icon {
                font-size: 20px;
            }
            .guild-stat-value {
                font-size: 16px;
                font-weight: bold;
                color: #ffd700;
            }
            .guild-stat-label {
                font-size: 10px;
                color: #a0a0a0;
            }
            .guild-tabs {
                display: flex;
                gap: 4px;
                background: rgba(0,0,0,0.3);
                padding: 6px;
                border-radius: 10px;
            }
            .guild-tab {
                flex: 1;
                padding: 10px 6px;
                background: transparent;
                border: none;
                color: #808080;
                font-size: 11px;
                font-weight: bold;
                cursor: pointer;
                border-radius: 8px;
            }
            .guild-tab.active {
                background: linear-gradient(180deg, #6b3fa0 0%, #4a2870 100%);
                color: #fff;
            }
            .guild-tab-content {
                min-height: 200px;
            }
            .guild-footer {
                margin-top: 12px;
                text-align: center;
            }

            /* Buildings Tab */
            .guild-buildings {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .guild-building {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 12px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border: 1px solid #5d3b8e;
                border-radius: 10px;
            }
            .guild-building.locked {
                opacity: 0.6;
            }
            .building-icon {
                font-size: 32px;
            }
            .building-info {
                flex: 1;
            }
            .building-name {
                font-size: 14px;
                font-weight: bold;
                color: #fff;
            }
            .building-level {
                font-size: 11px;
                color: #a0a0a0;
            }
            .building-effect {
                font-size: 10px;
                color: #4ade80;
                margin-top: 2px;
            }
            .building-action {
                text-align: center;
            }
            .building-action .btn {
                min-width: 70px;
            }
            .upgrade-cost {
                font-size: 10px;
                opacity: 0.8;
            }
            .building-maxed {
                font-size: 12px;
                font-weight: bold;
                color: #ffd700;
            }
            .guild-passive-income {
                padding: 12px;
                background: rgba(0,0,0,0.3);
                border-radius: 8px;
                margin-top: 12px;
                text-align: center;
            }
            .passive-title {
                font-size: 12px;
                color: #a0a0a0;
                margin-bottom: 6px;
            }
            .passive-values {
                display: flex;
                justify-content: center;
                gap: 16px;
                font-size: 14px;
                font-weight: bold;
                color: #4ade80;
            }

            /* Members Tab */
            .guild-members-list {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .guild-member {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 10px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border: 1px solid #5d3b8e;
                border-radius: 8px;
            }
            .guild-member.is-me {
                border-color: #6b3fa0;
                background: linear-gradient(180deg, #3d2b5e 0%, #2d1b4e 100%);
            }
            .member-avatar {
                font-size: 28px;
            }
            .member-info {
                flex: 1;
            }
            .member-name {
                font-size: 13px;
                font-weight: bold;
                color: #fff;
                display: flex;
                align-items: center;
                gap: 4px;
            }
            .role-icon {
                font-size: 12px;
            }
            .me-tag {
                font-size: 10px;
                color: #6b3fa0;
            }
            .member-meta {
                display: flex;
                gap: 8px;
                font-size: 11px;
                color: #a0a0a0;
            }
            .member-actions {
                display: flex;
                gap: 4px;
            }
            .member-actions .btn {
                padding: 6px 8px;
            }
            .guild-applications {
                margin-top: 16px;
                padding: 12px;
                background: rgba(0,0,0,0.3);
                border-radius: 8px;
            }
            .guild-applications h3 {
                font-size: 13px;
                color: #ffd700;
                margin-bottom: 10px;
            }
            .application-item {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px;
                background: rgba(0,0,0,0.2);
                border-radius: 6px;
                margin-bottom: 6px;
            }
            .app-name {
                flex: 1;
                font-size: 13px;
                color: #fff;
            }
            .app-time {
                font-size: 10px;
                color: #606080;
            }

            /* Donate Tab */
            .guild-donate {
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            .donate-header {
                display: flex;
                justify-content: space-between;
                padding: 12px;
                background: rgba(0,0,0,0.3);
                border-radius: 8px;
            }
            .your-contribution,
            .vault-status {
                text-align: center;
            }
            .contrib-label,
            .vault-label {
                display: block;
                font-size: 10px;
                color: #a0a0a0;
                margin-bottom: 2px;
            }
            .contrib-value,
            .vault-value {
                font-size: 14px;
                font-weight: bold;
                color: #ffd700;
            }
            .donate-cooldown {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                padding: 12px;
                background: rgba(239, 68, 68, 0.2);
                border: 1px solid #ef4444;
                border-radius: 8px;
                color: #f87171;
                font-size: 13px;
            }
            .donate-tiers {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }
            .donate-tier {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 12px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border: 1px solid #5d3b8e;
                border-radius: 8px;
            }
            .donate-tier.disabled {
                opacity: 0.5;
            }
            .tier-donate-amount {
                display: flex;
                align-items: center;
                gap: 4px;
            }
            .tier-icon {
                font-size: 18px;
            }
            .tier-value {
                font-size: 14px;
                font-weight: bold;
                color: #fbbf24;
            }
            .tier-rewards {
                flex: 1;
                text-align: center;
            }
            .tier-cp {
                display: block;
                font-size: 12px;
                color: #8b5cf6;
                font-weight: bold;
            }
            .tier-reward {
                font-size: 10px;
                color: #4ade80;
            }
            .donate-info {
                padding: 12px;
                background: rgba(0,0,0,0.2);
                border-radius: 8px;
                font-size: 11px;
                color: #808080;
            }
            .donate-info p {
                margin-bottom: 4px;
            }

            /* Log Tab */
            .guild-log-empty {
                text-align: center;
                padding: 40px;
                color: #606080;
            }
            .guild-log-list {
                display: flex;
                flex-direction: column;
                gap: 6px;
                max-height: 300px;
                overflow-y: auto;
            }
            .guild-log-entry {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 10px;
                background: rgba(0,0,0,0.3);
                border-radius: 6px;
                font-size: 12px;
            }
            .log-icon {
                font-size: 16px;
            }
            .log-message {
                flex: 1;
                color: #c0c0c0;
            }
            .log-time {
                font-size: 10px;
                color: #606080;
            }
        `;
        document.head.appendChild(style);
    }

    // ==========================================
    // PUBLIC API
    // ==========================================

    return {
        init,
        renderGuildScreen,
        getMemberBonuses,
        getCurrentGuild: () => currentGuild,
        isInGuild: () => currentGuild !== null
    };
})();
