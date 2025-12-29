/**
 * Dragon Raid Event Module with Epic Battle System
 * Complete implementation with synchronized team attacks and visual effects
 */
const DragonRaid = (function() {
    // Event configuration
    const CONFIG = {
        eventDuration: 24 * 60 * 60 * 1000,
        maxAttacksPerDay: 10,
        energyCost: 10,
        battleDuration: 30, // seconds
        turnInterval: 2000, // ms between attacks
        bossAttackChance: 0.4
    };

    // Boss data
    let bossData = {
        name: 'Ancient Fire Dragon',
        icon: '🐉',
        maxHp: 10000000,
        currentHp: 10000000,
        level: 50,
        attack: 500,
        defense: 200,
        eventStartTime: null,
        eventEndTime: null
    };

    // Battle state
    let battleState = null;
    let battleInterval = null;
    let rankings = [];
    let timerInterval = null;

    /**
     * Initialize module
     */
    function init() {
        loadEventState();
        generateRankings();
        setupEventListeners();
        startTimer();
        renderBanner();
        console.log('[DragonRaid] Module ready');
    }

    /**
     * Load event state
     */
    function loadEventState() {
        const now = Date.now();
        
        if (!bossData.eventStartTime || now > bossData.eventEndTime) {
            startNewEvent();
        }
        
        const eventState = GameState.get('events.dragonRaid') || {};
        const lastAttack = eventState.lastAttack;
        if (lastAttack && !Utils.isSameDay(lastAttack, now)) {
            GameState.set('events.dragonRaid.attacksToday', 0);
        }
        
        simulateGlobalDamage();
    }

    /**
     * Start new event
     */
    function startNewEvent() {
        const now = Date.now();
        bossData.eventStartTime = now;
        bossData.eventEndTime = now + CONFIG.eventDuration;
        bossData.currentHp = bossData.maxHp;
        
        const bosses = [
            { name: 'Ancient Fire Dragon', icon: '🐉', element: 'fire' },
            { name: 'Frost Wyrm', icon: '🐲', element: 'water' },
            { name: 'Shadow Serpent', icon: '🐍', element: 'dark' },
            { name: 'Storm Phoenix', icon: '🦅', element: 'wind' },
            { name: 'Earth Titan', icon: '🗿', element: 'earth' }
        ];
        
        const boss = bosses[Math.floor(Math.random() * bosses.length)];
        bossData.name = boss.name;
        bossData.icon = boss.icon;
        bossData.element = boss.element;
        
        GameState.set('events.dragonRaid.totalDamage', 0);
        GameState.set('events.dragonRaid.attacksToday', 0);
        GameState.set('events.dragonRaid.highestHit', 0);
        GameState.set('events.dragonRaid.claimedTiers', []);
    }

    /**
     * Simulate global damage
     */
    function simulateGlobalDamage() {
        const timeSinceStart = Date.now() - bossData.eventStartTime;
        const hoursElapsed = timeSinceStart / (1000 * 60 * 60);
        const simulatedDamage = bossData.maxHp * (hoursElapsed * Utils.randomFloat(0.01, 0.03));
        const eventState = GameState.get('events.dragonRaid') || {};
        const playerDamage = eventState.totalDamage || 0;
        
        bossData.currentHp = Math.max(0, bossData.maxHp - simulatedDamage - playerDamage);
    }

    /**
     * Generate rankings
     */
    function generateRankings() {
        const eventState = GameState.get('events.dragonRaid') || {};
        const playerDamage = eventState.totalDamage || 0;
        const playerName = GameState.get('player.name');
        const playerAvatar = GameState.get('player.avatar');
        
        const names = ['DragonSlayer', 'ShadowBlade', 'FireMage', 'IceQueen', 'ThunderKnight',
                       'DarkLord', 'LightBringer', 'StormRider', 'VoidWalker', 'SoulReaper'];
        const avatars = ['🦸', '🧙', '🧝', '🦹', '🧛', '👸', '🤴', '🥷', '🧚', '👻'];
        
        rankings = [];
        
        for (let i = 0; i < 20; i++) {
            rankings.push({
                name: names[i % names.length] + Utils.randomInt(1, 999),
                avatar: avatars[i % avatars.length],
                damage: Utils.randomInt(50000, 5000000),
                isPlayer: false
            });
        }
        
        rankings.push({
            name: playerName,
            avatar: playerAvatar,
            damage: playerDamage,
            isPlayer: true
        });
        
        rankings.sort((a, b) => b.damage - a.damage);
        rankings.forEach((r, i) => r.position = i + 1);
    }

    /**
     * Setup event listeners
     */
    function setupEventListeners() {
        document.getElementById('dragon-raid-banner')?.addEventListener('click', () => {
            openDragonRaidScreen();
            Utils.vibrate(30);
        });

        document.getElementById('dragon-raid-back')?.addEventListener('click', () => {
            UI.navigateTo('home');
            Utils.vibrate(20);
        });

        document.getElementById('dragon-attack-btn')?.addEventListener('click', () => {
            startBattle();
        });

        document.getElementById('dragon-refresh-rankings')?.addEventListener('click', () => {
            generateRankings();
            renderRankings();
            Utils.vibrate(20);
        });
    }

    /**
     * Start timer
     */
    function startTimer() {
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(updateTimer, 1000);
        updateTimer();
    }

    /**
     * Update timer
     */
    function updateTimer() {
        const timeLeft = Math.max(0, bossData.eventEndTime - Date.now());
        
        if (timeLeft <= 0) {
            startNewEvent();
            generateRankings();
            renderBanner();
            renderScreen();
            return;
        }
        
        const h = Math.floor(timeLeft / 3600000);
        const m = Math.floor((timeLeft % 3600000) / 60000);
        const s = Math.floor((timeLeft % 60000) / 1000);
        const timeStr = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        
        const bannerTimer = document.getElementById('dragon-raid-timer');
        const screenTimer = document.getElementById('dragon-raid-timer-large');
        if (bannerTimer) bannerTimer.textContent = timeStr;
        if (screenTimer) screenTimer.textContent = timeStr;
    }

    /**
     * Render banner
     */
    function renderBanner() {
        const hpPercent = (bossData.currentHp / bossData.maxHp) * 100;
        const percentEl = document.getElementById('dragon-hp-percent');
        const fillEl = document.getElementById('dragon-hp-fill');
        
        if (percentEl) percentEl.textContent = `${Math.floor(hpPercent)}%`;
        if (fillEl) fillEl.style.width = `${hpPercent}%`;
        
        // Update timer
        updateTimer();
    }

    /**
     * Open Dragon Raid screen
     */
    function openDragonRaidScreen() {
        UI.showScreen('dragon-raid');
        renderScreen();
    }

    /**
     * Render screen
     */
    function renderScreen() {
        renderBossArea();
        renderAttackSection();
        renderRankings();
        renderRewards();
    }

    /**
     * Render boss area
     */
    function renderBossArea() {
        const bossIcon = document.getElementById('dragon-boss-icon');
        const bossName = document.getElementById('dragon-boss-name');
        const bossLevel = document.getElementById('dragon-boss-level');
        const hpCurrent = document.getElementById('dragon-boss-hp-current');
        const hpMax = document.getElementById('dragon-boss-hp-max');
        const hpFill = document.getElementById('dragon-boss-hp-fill');
        
        if (bossIcon) bossIcon.textContent = bossData.icon;
        if (bossName) bossName.textContent = bossData.name;
        if (bossLevel) bossLevel.textContent = `Level ${bossData.level} World Boss`;
        if (hpCurrent) hpCurrent.textContent = Utils.formatNumber(Math.floor(bossData.currentHp));
        if (hpMax) hpMax.textContent = Utils.formatNumber(bossData.maxHp);
        if (hpFill) hpFill.style.width = `${(bossData.currentHp / bossData.maxHp) * 100}%`;
    }

    /**
     * Render attack section
     */
    function renderAttackSection() {
        const eventState = GameState.get('events.dragonRaid') || {};
        const attacksToday = eventState.attacksToday || 0;
        const totalDamage = eventState.totalDamage || 0;
        
        const damageEl = document.getElementById('dragon-your-damage');
        const attacksEl = document.getElementById('dragon-attacks-today');
        const attackBtn = document.getElementById('dragon-attack-btn');
        
        if (damageEl) damageEl.textContent = Utils.formatNumber(totalDamage);
        if (attacksEl) attacksEl.textContent = `${attacksToday} / ${CONFIG.maxAttacksPerDay}`;
        
        if (attackBtn) {
            const canAttack = attacksToday < CONFIG.maxAttacksPerDay && 
                              GameState.get('resources.stamina') >= CONFIG.energyCost &&
                              bossData.currentHp > 0;
            attackBtn.disabled = !canAttack;
        }
    }

    /**
     * Start epic battle
     */
    function startBattle() {
        const eventState = GameState.get('events.dragonRaid') || {};
        const attacksToday = eventState.attacksToday || 0;
        const currentEnergy = GameState.get('resources.stamina');
        
        if (attacksToday >= CONFIG.maxAttacksPerDay) {
            UI.showToast('No attacks remaining today!', 'warning');
            return;
        }
        
        if (currentEnergy < CONFIG.energyCost) {
            UI.showToast(`Need ${CONFIG.energyCost} energy!`, 'warning');
            return;
        }
        
        if (bossData.currentHp <= 0) {
            UI.showToast('Boss already defeated!', 'info');
            return;
        }
        
        // Get player team
        const deckCards = GameState.get('decks.attack.cards') || [];
        const allCards = GameState.get('cards') || [];
        
        if (deckCards.length === 0) {
            UI.showToast('Set up your attack deck first!', 'warning');
            return;
        }
        
        // Consume energy
        GameState.decrement('resources.stamina', CONFIG.energyCost);
        GameState.increment('events.dragonRaid.attacksToday', 1);
        
        // Create team
        const team = deckCards.map(cardId => {
            const card = allCards.find(c => c.id === cardId);
            if (!card) return null;
            return {
                id: card.id,
                name: card.name,
                portrait: card.portrait,
                rarity: card.rarity,
                element: card.element,
                attack: card.attack || 100,
                defense: card.defense || 50,
                maxHp: card.hp || 500,
                currentHp: card.hp || 500,
                isAlive: true
            };
        }).filter(Boolean);
        
        // Initialize battle state
        battleState = {
            team: team,
            bossHp: bossData.currentHp,
            bossMaxHp: bossData.maxHp,
            totalDamage: 0,
            turn: 0,
            maxTurns: 15,
            combo: 0,
            buffs: [],
            isRunning: true
        };
        
        // Show battle screen
        UI.showScreen('dragon-battle');
        renderBattleArena();
        
        // Start battle loop
        setTimeout(() => {
            runBattleTurn();
        }, 1000);
    }

    /**
     * Render battle arena
     */
    function renderBattleArena() {
        const arena = document.getElementById('dragon-battle-arena');
        if (!arena) return;
        
        const teamHtml = battleState.team.map((hero, i) => `
            <div class="battle-hero-card rarity-${hero.rarity}" id="battle-hero-${i}" data-index="${i}">
                <div class="battle-hero-portrait">${hero.portrait}</div>
                <div class="battle-hero-hp">
                    <div class="battle-hero-hp-fill" id="hero-hp-${i}" style="width: 100%"></div>
                </div>
                <div class="battle-hero-name">${hero.name.substring(0, 8)}</div>
                <div class="battle-buffs-container" id="hero-buffs-${i}"></div>
            </div>
        `).join('');
        
        arena.innerHTML = `
            <div class="battle-bg-effects">
                <div class="battle-bg-fire"></div>
                <div class="battle-particles" id="battle-particles"></div>
            </div>
            
            <div class="battle-header">
                <button class="battle-flee-btn" id="battle-flee-btn">✕ Flee</button>
                <div class="battle-turn-counter">Turn <span id="battle-turn">0</span> ⚔️ FIGHT TO DEATH</div>
                <div class="battle-timer" id="battle-timer">⚔️</div>
            </div>
            
            <div class="battle-combo-display" id="battle-combo" style="display: none;">
                <div class="combo-count" id="combo-count">0</div>
                <div class="combo-label">COMBO</div>
            </div>
            
            <div class="battle-boss-section">
                <div class="battle-boss-sprite">
                    <div class="battle-boss-icon" id="battle-boss-icon">${bossData.icon}</div>
                </div>
                <div class="battle-boss-name">${bossData.name}</div>
                <div class="battle-boss-hp-bar">
                    <div class="battle-boss-hp-fill" id="battle-boss-hp" style="width: ${(battleState.bossHp / battleState.bossMaxHp) * 100}%"></div>
                    <div class="battle-boss-hp-text">
                        <span id="battle-boss-hp-text">${Utils.formatNumber(Math.floor(battleState.bossHp))}</span>
                    </div>
                </div>
            </div>
            
            <div class="battle-vs-divider">
                <div class="battle-vs-text">⚔️</div>
            </div>
            
            <div class="battle-team-section">
                <div class="battle-team-label">YOUR TEAM</div>
                <div class="battle-team-grid" id="battle-team-grid">
                    ${teamHtml}
                </div>
                <div class="battle-team-stats">
                    <div class="team-stat team-stat-atk">
                        <span class="team-stat-icon">⚔️</span>
                        <span class="team-stat-value">${Utils.formatNumber(battleState.team.reduce((s, h) => s + h.attack, 0))}</span>
                    </div>
                    <div class="team-stat team-stat-def">
                        <span class="team-stat-icon">🛡️</span>
                        <span class="team-stat-value">${Utils.formatNumber(battleState.team.reduce((s, h) => s + h.defense, 0))}</span>
                    </div>
                </div>
            </div>
            
            <div class="battle-action-log" id="battle-action-log"></div>
            <div class="skill-effect-overlay" id="skill-effects"></div>
        `;
        
        // Add particles
        createParticles();
        
        // Setup flee button
        document.getElementById('battle-flee-btn')?.addEventListener('click', () => {
            endBattle(false, true);
        });
    }

    /**
     * Create floating particles
     */
    function createParticles() {
        const container = document.getElementById('battle-particles');
        if (!container) return;
        
        for (let i = 0; i < 20; i++) {
            const particle = document.createElement('div');
            particle.className = 'battle-particle';
            particle.style.left = `${Math.random() * 100}%`;
            particle.style.animationDelay = `${Math.random() * 3}s`;
            particle.style.background = ['#ff6600', '#ff4400', '#ffaa00', '#ff0000'][Math.floor(Math.random() * 4)];
            container.appendChild(particle);
        }
    }

    /**
     * Run a battle turn
     */
    function runBattleTurn() {
        if (!battleState || !battleState.isRunning) return;
        
        battleState.turn++;
        document.getElementById('battle-turn').textContent = battleState.turn;
        
        // Check end conditions - NO TURN LIMIT, fight until death!
        if (battleState.bossHp <= 0) {
            endBattle(true); // Victory - boss defeated
            return;
        }
        
        if (battleState.team.every(h => !h.isAlive)) {
            endBattle(false); // Defeat - all heroes dead
            return;
        }
        
        // Alternate between team attack and boss attack
        if (battleState.turn % 2 === 1) {
            performTeamAttack();
        } else {
            performBossAttack();
        }
        
        // Schedule next turn
        battleInterval = setTimeout(() => runBattleTurn(), CONFIG.turnInterval);
    }

    /**
     * Perform synchronized team attack
     */
    function performTeamAttack() {
        const aliveHeroes = battleState.team.filter(h => h.isAlive);
        if (aliveHeroes.length === 0) return;
        
        battleState.combo++;
        updateComboDisplay();
        
        // Calculate combined damage
        let totalDamage = 0;
        const isSyncAttack = aliveHeroes.length >= 3;
        const syncBonus = isSyncAttack ? 1.5 : 1;
        
        aliveHeroes.forEach((hero, i) => {
            const baseDamage = hero.attack * Utils.randomFloat(0.9, 1.1);
            const isCritical = Math.random() < 0.2;
            const critMultiplier = isCritical ? 2 : 1;
            const comboBonua = 1 + (battleState.combo * 0.05);
            
            const damage = Math.floor(baseDamage * critMultiplier * syncBonus * comboBonua);
            totalDamage += damage;
            
            // Animate hero
            setTimeout(() => {
                const heroEl = document.getElementById(`battle-hero-${battleState.team.indexOf(hero)}`);
                if (heroEl) {
                    heroEl.classList.add('attacking');
                    setTimeout(() => heroEl.classList.remove('attacking'), 600);
                }
            }, i * 100);
        });
        
        // Show action text
        if (isSyncAttack) {
            showActionText('⚡ SYNCHRONIZED ATTACK! ⚡');
            showSyncEffect();
        } else {
            showActionText('ATTACK!');
        }
        
        // Apply damage after animation
        setTimeout(() => {
            // Boss takes damage
            battleState.bossHp = Math.max(0, battleState.bossHp - totalDamage);
            battleState.totalDamage += totalDamage;
            
            // Update UI
            updateBossHp();
            
            // Show damage
            const isCrit = totalDamage > battleState.team.reduce((s, h) => s + h.attack, 0) * 1.5;
            showDamageNumber(totalDamage, isCrit ? 'super' : 'critical', 'boss');
            
            // Hit effect on boss
            const bossIcon = document.getElementById('battle-boss-icon');
            if (bossIcon) {
                bossIcon.classList.add('hit');
                setTimeout(() => bossIcon.classList.remove('hit'), 400);
            }
            
            // Screen shake
            shakeScreen(isSyncAttack ? 'heavy' : 'medium');
            
            Utils.vibrate(isSyncAttack ? [50, 30, 50, 30, 100] : [50, 30, 50]);
        }, 400);
    }

    /**
     * Perform boss attack
     */
    function performBossAttack() {
        const aliveHeroes = battleState.team.filter(h => h.isAlive);
        if (aliveHeroes.length === 0) return;
        
        showActionText('🔥 DRAGON ATTACKS! 🔥');
        
        // Animate boss
        const bossIcon = document.getElementById('battle-boss-icon');
        if (bossIcon) {
            bossIcon.classList.add('attacking');
            setTimeout(() => bossIcon.classList.remove('attacking'), 800);
        }
        
        // Apply damage to heroes after animation
        setTimeout(() => {
            const isAoeAttack = Math.random() < 0.3;
            
            if (isAoeAttack) {
                // AOE attack - hits all heroes
                showActionText('💥 INFERNO BREATH! 💥');
                showExplosionEffect();
                shakeScreen('heavy');
                
                aliveHeroes.forEach((hero, i) => {
                    const damage = Math.floor(bossData.attack * 0.6 * Utils.randomFloat(0.8, 1.2));
                    applyDamageToHero(hero, damage);
                });
            } else {
                // Single target attack
                const target = aliveHeroes[Math.floor(Math.random() * aliveHeroes.length)];
                const damage = Math.floor(bossData.attack * Utils.randomFloat(0.9, 1.3));
                applyDamageToHero(target, damage);
                shakeScreen('medium');
            }
            
            Utils.vibrate([100, 50, 100]);
        }, 500);
    }

    /**
     * Apply damage to hero
     */
    function applyDamageToHero(hero, damage) {
        const heroIndex = battleState.team.indexOf(hero);
        const heroEl = document.getElementById(`battle-hero-${heroIndex}`);
        
        // Apply defense reduction
        const actualDamage = Math.max(1, damage - Math.floor(hero.defense * 0.3));
        hero.currentHp = Math.max(0, hero.currentHp - actualDamage);
        
        // Show damage number
        showDamageNumber(actualDamage, 'normal', 'hero', heroIndex);
        
        // Animate hit
        if (heroEl) {
            heroEl.classList.add('hit');
            setTimeout(() => heroEl.classList.remove('hit'), 400);
        }
        
        // Update HP bar
        const hpPercent = (hero.currentHp / hero.maxHp) * 100;
        const hpBar = document.getElementById(`hero-hp-${heroIndex}`);
        if (hpBar) {
            hpBar.style.width = `${hpPercent}%`;
            hpBar.classList.remove('low', 'critical');
            if (hpPercent <= 25) hpBar.classList.add('critical');
            else if (hpPercent <= 50) hpBar.classList.add('low');
        }
        
        // Check if dead
        if (hero.currentHp <= 0) {
            hero.isAlive = false;
            if (heroEl) heroEl.classList.add('dead');
            battleState.combo = 0; // Reset combo on death
            updateComboDisplay();
        }
    }

    /**
     * Update boss HP display
     */
    function updateBossHp() {
        const hpBar = document.getElementById('battle-boss-hp');
        const hpText = document.getElementById('battle-boss-hp-text');
        
        if (hpBar) {
            hpBar.style.width = `${(battleState.bossHp / battleState.bossMaxHp) * 100}%`;
        }
        if (hpText) {
            hpText.textContent = Utils.formatNumber(Math.floor(battleState.bossHp));
        }
    }

    /**
     * Update combo display
     */
    function updateComboDisplay() {
        const comboContainer = document.getElementById('battle-combo');
        const comboCount = document.getElementById('combo-count');
        
        if (battleState.combo > 1) {
            if (comboContainer) comboContainer.style.display = 'block';
            if (comboCount) {
                comboCount.textContent = battleState.combo;
                comboCount.style.animation = 'none';
                comboCount.offsetHeight; // Trigger reflow
                comboCount.style.animation = 'comboPulse 0.3s ease-out';
            }
        } else {
            if (comboContainer) comboContainer.style.display = 'none';
        }
    }

    /**
     * Show action text
     */
    function showActionText(text) {
        const logContainer = document.getElementById('battle-action-log');
        if (!logContainer) return;
        
        logContainer.innerHTML = `<div class="battle-action-text">${text}</div>`;
        
        setTimeout(() => {
            logContainer.innerHTML = '';
        }, 1500);
    }

    /**
     * Show damage number
     */
    function showDamageNumber(damage, type, target, heroIndex = 0) {
        const arena = document.getElementById('dragon-battle-arena');
        if (!arena) return;
        
        const damageEl = document.createElement('div');
        damageEl.className = `battle-damage-popup ${type}`;
        damageEl.textContent = Utils.formatNumber(damage);
        
        if (target === 'boss') {
            damageEl.style.top = '200px';
            damageEl.style.left = `${50 + Utils.randomInt(-20, 20)}%`;
            damageEl.style.transform = 'translateX(-50%)';
        } else {
            const heroEl = document.getElementById(`battle-hero-${heroIndex}`);
            if (heroEl) {
                const rect = heroEl.getBoundingClientRect();
                const arenaRect = arena.getBoundingClientRect();
                damageEl.style.top = `${rect.top - arenaRect.top}px`;
                damageEl.style.left = `${rect.left - arenaRect.left + 30}px`;
            }
        }
        
        arena.appendChild(damageEl);
        
        setTimeout(() => damageEl.remove(), 1200);
    }

    /**
     * Show sync attack effect
     */
    function showSyncEffect() {
        const effectsContainer = document.getElementById('skill-effects');
        if (!effectsContainer) return;
        
        effectsContainer.innerHTML = `
            <div class="sync-attack-effect">
                <div class="magic-circle-container">
                    <div class="magic-circle magic-circle-1"></div>
                    <div class="magic-circle magic-circle-2"></div>
                    <div class="magic-circle magic-circle-3"></div>
                </div>
                <div class="sync-beam"></div>
                <div class="sync-burst"></div>
                <div class="energy-lines">
                    <div class="energy-line line-1"></div>
                    <div class="energy-line line-2"></div>
                    <div class="energy-line line-3"></div>
                    <div class="energy-line line-4"></div>
                    <div class="energy-line line-5"></div>
                </div>
                <div class="rune-symbols">
                    <span class="rune rune-1">✦</span>
                    <span class="rune rune-2">✧</span>
                    <span class="rune rune-3">⚝</span>
                    <span class="rune rune-4">✦</span>
                </div>
            </div>
            <div class="skill-effect-flash"></div>
        `;
        
        setTimeout(() => {
            effectsContainer.innerHTML = '';
        }, 1200);
    }

    /**
     * Show explosion effect
     */
    function showExplosionEffect() {
        const effectsContainer = document.getElementById('skill-effects');
        if (!effectsContainer) return;
        
        effectsContainer.innerHTML = `
            <div class="skill-effect-explosion"></div>
            <div class="skill-effect-flash" style="background: rgba(255, 100, 0, 0.5)"></div>
        `;
        
        setTimeout(() => {
            effectsContainer.innerHTML = '';
        }, 600);
    }

    /**
     * Screen shake effect
     */
    function shakeScreen(intensity) {
        const arena = document.getElementById('dragon-battle-arena');
        if (!arena) return;
        
        arena.classList.remove('shake-light', 'shake-medium', 'shake-heavy');
        arena.classList.add(`shake-${intensity}`);
        
        setTimeout(() => {
            arena.classList.remove(`shake-${intensity}`);
        }, 500);
    }

    /**
     * End battle
     */
    function endBattle(victory, fled = false) {
        battleState.isRunning = false;
        if (battleInterval) {
            clearTimeout(battleInterval);
            battleInterval = null;
        }
        
        // Update global boss HP
        bossData.currentHp = battleState.bossHp;
        
        // Save damage to GameState
        const currentTotal = GameState.get('events.dragonRaid.totalDamage') || 0;
        GameState.set('events.dragonRaid.totalDamage', currentTotal + battleState.totalDamage);
        GameState.set('events.dragonRaid.lastAttack', Date.now());
        
        const currentHighest = GameState.get('events.dragonRaid.highestHit') || 0;
        if (battleState.totalDamage > currentHighest) {
            GameState.set('events.dragonRaid.highestHit', battleState.totalDamage);
        }
        
        // Calculate rewards
        const goldReward = Math.floor(battleState.totalDamage / 100);
        const expReward = Math.floor(battleState.totalDamage / 200);
        
        if (!fled) {
            GameState.increment('resources.gold', goldReward);
            GameState.increment('player.exp', expReward);
        }
        
        // Show result
        setTimeout(() => {
            showBattleResult(victory, fled, goldReward, expReward);
        }, 500);
    }

    /**
     * Show battle result
     */
    function showBattleResult(victory, fled, goldReward, expReward) {
        const arena = document.getElementById('dragon-battle-arena');
        if (!arena) return;
        
        const resultHtml = `
            <div class="battle-result-overlay">
                <div class="battle-result-icon">${fled ? '🏃' : victory ? '🏆' : '⚔️'}</div>
                <div class="battle-result-title ${victory ? 'victory' : 'defeat'}">
                    ${fled ? 'FLED!' : victory ? 'VICTORY!' : 'BATTLE COMPLETE!'}
                </div>
                <div class="battle-result-damage">
                    Total Damage: ${Utils.formatNumber(battleState.totalDamage)}
                </div>
                ${!fled ? `
                    <div class="battle-result-rewards">
                        <div class="battle-reward-item">
                            <div class="battle-reward-icon">💰</div>
                            <div class="battle-reward-amount">+${Utils.formatNumber(goldReward)}</div>
                        </div>
                        <div class="battle-reward-item">
                            <div class="battle-reward-icon">✨</div>
                            <div class="battle-reward-amount">+${Utils.formatNumber(expReward)} EXP</div>
                        </div>
                    </div>
                ` : ''}
                <button class="battle-result-btn" id="battle-result-continue">Continue</button>
            </div>
        `;
        
        arena.innerHTML += resultHtml;
        
        document.getElementById('battle-result-continue')?.addEventListener('click', () => {
            // Return to dragon raid screen
            generateRankings();
            UI.showScreen('dragon-raid');
            renderScreen();
            renderBanner();
            Utils.vibrate(30);
        });
        
        Utils.vibrate(victory ? [50, 30, 50, 30, 100, 50, 150] : [100, 50, 100]);
    }

    /**
     * Render rankings
     */
    function renderRankings() {
        const container = document.getElementById('dragon-rankings-list');
        const yourRankEl = document.getElementById('dragon-your-rank');
        
        if (!container) return;
        
        const top10 = rankings.slice(0, 10);
        
        container.innerHTML = top10.map(rank => {
            let positionClass = '';
            if (rank.position === 1) positionClass = 'top-1';
            else if (rank.position === 2) positionClass = 'top-2';
            else if (rank.position === 3) positionClass = 'top-3';
            if (rank.isPlayer) positionClass += ' you';
            
            return `
                <div class="ranking-item ${positionClass}">
                    <div class="ranking-position">${rank.position}</div>
                    <div class="ranking-avatar">${rank.avatar}</div>
                    <div class="ranking-info">
                        <div class="ranking-name">${rank.name}${rank.isPlayer ? ' (You)' : ''}</div>
                        <div class="ranking-damage">${Utils.formatNumber(rank.damage)} DMG</div>
                    </div>
                </div>
            `;
        }).join('');
        
        const player = rankings.find(r => r.isPlayer);
        if (yourRankEl && player) {
            yourRankEl.textContent = `#${player.position}`;
        }
    }

    /**
     * Render rewards
     */
    function renderRewards() {
        const container = document.getElementById('dragon-rewards-tiers');
        if (!container) return;
        
        const eventState = GameState.get('events.dragonRaid') || {};
        const claimedTiers = eventState.claimedTiers || [];
        const player = rankings.find(r => r.isPlayer);
        const playerRank = player ? player.position : 999;
        
        const rewardTiers = [
            { rank: '1', min: 1, max: 1, rewards: [{ icon: '💎', amount: 1000 }, { icon: '💰', amount: 100000 }] },
            { rank: '2-3', min: 2, max: 3, rewards: [{ icon: '💎', amount: 500 }, { icon: '💰', amount: 50000 }] },
            { rank: '4-10', min: 4, max: 10, rewards: [{ icon: '💎', amount: 200 }, { icon: '💰', amount: 20000 }] },
            { rank: '11-50', min: 11, max: 50, rewards: [{ icon: '💎', amount: 100 }, { icon: '💰', amount: 10000 }] },
            { rank: '51-100', min: 51, max: 100, rewards: [{ icon: '💎', amount: 50 }, { icon: '💰', amount: 5000 }] }
        ];
        
        container.innerHTML = rewardTiers.map((tier, index) => {
            const isClaimed = claimedTiers.includes(index);
            const isEligible = playerRank >= tier.min && playerRank <= tier.max;
            const isClaimable = isEligible && bossData.currentHp <= 0 && !isClaimed;
            
            return `
                <div class="reward-tier ${isClaimed ? 'claimed' : ''} ${isClaimable ? 'claimable' : ''}">
                    <div class="reward-tier-rank">Rank ${tier.rank}</div>
                    <div class="reward-tier-items">
                        ${tier.rewards.map(r => `
                            <div class="reward-item">
                                <span class="reward-item-icon">${r.icon}</span>
                                <span class="reward-item-amount">${Utils.formatNumberShort(r.amount)}</span>
                            </div>
                        `).join('')}
                    </div>
                    ${isClaimed ? '<span class="reward-claimed-check">✓</span>' : 
                      isClaimable ? `<button class="reward-claim-btn" data-tier="${index}">Claim</button>` : ''}
                </div>
            `;
        }).join('');
        
        container.querySelectorAll('.reward-claim-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                claimReward(parseInt(btn.dataset.tier));
            });
        });
    }

    /**
     * Claim reward
     */
    function claimReward(tierIndex) {
        const rewardData = [
            { gems: 1000, gold: 100000 },
            { gems: 500, gold: 50000 },
            { gems: 200, gold: 20000 },
            { gems: 100, gold: 10000 },
            { gems: 50, gold: 5000 }
        ];
        
        const rewards = rewardData[tierIndex];
        if (!rewards) return;
        
        const claimedTiers = GameState.get('events.dragonRaid.claimedTiers') || [];
        claimedTiers.push(tierIndex);
        GameState.set('events.dragonRaid.claimedTiers', claimedTiers);
        
        GameState.addResources(rewards);
        
        UI.showToast(`Claimed ${Utils.formatNumber(rewards.gems)} Gems & ${Utils.formatNumber(rewards.gold)} Gold!`, 'success');
        Utils.vibrate([50, 30, 50, 30, 50]);
        
        renderRewards();
    }

    // Public API
    return {
        init,
        renderBanner,
        openDragonRaidScreen,
        startBattle
    };
})();
