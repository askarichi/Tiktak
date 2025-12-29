/**
 * Battle Module
 * Complete auto-battle system with team combat, skills, buffs, and visual effects
 */
const Battle = (function() {
    
    // ==========================================
    // BATTLE CONSTANTS
    // ==========================================
    
    const BATTLE_TYPES = {
        QUEST: 'quest',
        PVP: 'pvp',
        BOSS: 'boss',
        DRAGON_RAID: 'dragon_raid'
    };

    const BATTLE_CONFIG = {
        maxTurns: 30,
        turnDelay: 1500,
        animationDelay: 800,
        criticalChance: 0.15,
        criticalMultiplier: 1.5,
        elementAdvantage: 0.25,
        elementDisadvantage: -0.15,
        baseAccuracy: 0.95,
        energyCost: {
            quest: 5,
            pvp: 10,
            boss: 15
        }
    };

    const ELEMENT_CHART = {
        fire: { strong: 'wind', weak: 'water' },
        water: { strong: 'fire', weak: 'earth' },
        earth: { strong: 'water', weak: 'wind' },
        wind: { strong: 'earth', weak: 'fire' },
        light: { strong: 'dark', weak: 'dark' },
        dark: { strong: 'light', weak: 'light' }
    };

    // ==========================================
    // BATTLE STATE
    // ==========================================
    
    let currentBattle = null;
    let battleInterval = null;
    let isPaused = false;
    let battleModal = null;

    // ==========================================
    // BATTLE INITIALIZATION
    // ==========================================

    /**
     * Initialize battle module
     */
    function init() {
        setupBattleEvents();
        console.log('[Battle] Module ready');
    }

    /**
     * Setup battle screen events
     */
    function setupBattleEvents() {
        const findOpponentBtn = document.getElementById('btn-find-opponent');
        const battleLogBtn = document.getElementById('btn-battle-log');

        if (findOpponentBtn) {
            findOpponentBtn.addEventListener('click', () => {
                startPvPBattle();
                Utils.vibrate(30);
            });
        }

        if (battleLogBtn) {
            battleLogBtn.addEventListener('click', () => {
                showBattleLog();
                Utils.vibrate(20);
            });
        }
    }

    /**
     * Create a battle unit from a card
     */
    function createBattleUnit(card, isPlayer = true) {
        return {
            id: card.id,
            name: card.name,
            portrait: card.portrait,
            element: card.element,
            type: card.type,
            rarity: card.rarity,
            level: card.level,
            isPlayer: isPlayer,
            
            // Battle stats
            maxHp: card.hp || 500,
            currentHp: card.hp || 500,
            attack: card.attack || 100,
            defense: card.defense || 50,
            speed: 100 + Utils.randomInt(-10, 10),
            
            // Combat modifiers
            critRate: BATTLE_CONFIG.criticalChance,
            critDamage: BATTLE_CONFIG.criticalMultiplier,
            accuracy: BATTLE_CONFIG.baseAccuracy,
            evasion: 0.05,
            
            // Skills
            skill: card.skill ? { ...card.skill, currentCooldown: 0 } : null,
            passive: card.passive || null,
            
            // Buffs/Debuffs
            buffs: [],
            debuffs: [],
            
            // State
            isAlive: true,
            actionGauge: Utils.randomInt(0, 50),
            
            // Battle stats tracking
            damageDealt: 0,
            damageTaken: 0,
            healingDone: 0,
            skillsUsed: 0
        };
    }

    /**
     * Create team from deck
     */
    function createTeamFromDeck(deckType = 'attack') {
        const deckCards = GameState.get(`decks.${deckType}.cards`) || [];
        const allCards = Cards.getAllCards();
        
        const team = [];
        deckCards.forEach(cardId => {
            const card = allCards.find(c => c.id === cardId);
            if (card) {
                team.push(createBattleUnit(card, true));
            }
        });
        
        return team;
    }

    /**
     * Generate enemy team for quest/PvP
     */
    function generateEnemyTeam(level = 1, count = 5, type = 'quest') {
        const templates = Cards.getAllTemplates();
        const team = [];
        
        // Filter by difficulty
        let allowedRarities = ['N', 'R'];
        if (level > 3) allowedRarities.push('SR');
        if (level > 6) allowedRarities.push('SSR');
        if (level > 9) allowedRarities.push('UR');
        
        const availableTemplates = templates.filter(t => allowedRarities.includes(t.rarity));
        
        for (let i = 0; i < count; i++) {
            const template = Utils.randomElement(availableTemplates);
            if (template) {
                const card = Cards.createCard(template.id, {
                    level: Math.max(1, level + Utils.randomInt(-2, 2)),
                    stars: Math.min(5, 1 + Math.floor(level / 3))
                });
                team.push(createBattleUnit(card, false));
            }
        }
        
        return team;
    }

    /**
     * Generate PvP opponent
     */
    function generatePvPOpponent() {
        const playerLevel = GameState.get('player.level') || 1;
        const opponentLevel = Math.max(1, playerLevel + Utils.randomInt(-2, 2));
        
        const names = ['DragonSlayer', 'ShadowBlade', 'FireMage', 'IceQueen', 'ThunderKnight', 
                       'DarkLord', 'LightBringer', 'StormRider', 'VoidWalker', 'SoulReaper'];
        const avatars = ['🦸', '🧙', '🧝', '🦹', '🧛', '👸', '🤴', '🥷', '🧚', '👻'];
        
        return {
            name: Utils.randomElement(names) + Utils.randomInt(1, 999),
            avatar: Utils.randomElement(avatars),
            level: opponentLevel,
            team: generateEnemyTeam(opponentLevel, 5, 'pvp')
        };
    }

    // ==========================================
    // BATTLE FLOW
    // ==========================================

    /**
     * Start a PvP battle
     */
    function startPvPBattle() {
        const playerTeam = createTeamFromDeck('attack');
        
        if (playerTeam.length === 0) {
            UI.showToast('Set up your attack deck first!', 'warning');
            return;
        }
        
        // Check energy
        const energyCost = BATTLE_CONFIG.energyCost.pvp;
        const currentEnergy = GameState.get('resources.stamina');
        
        if (currentEnergy < energyCost) {
            UI.showToast(`Need ${energyCost} energy to battle!`, 'warning');
            return;
        }
        
        // Consume energy
        GameState.decrement('resources.stamina', energyCost);
        
        // Generate opponent
        const opponent = generatePvPOpponent();
        
        // Start battle
        startBattle({
            type: BATTLE_TYPES.PVP,
            playerTeam: playerTeam,
            enemyTeam: opponent.team,
            enemyInfo: {
                name: opponent.name,
                avatar: opponent.avatar,
                level: opponent.level
            },
            rewards: {
                gold: 500 + (opponent.level * 50),
                exp: 50 + (opponent.level * 10),
                battlePoints: 10
            }
        });
    }

    /**
     * Start a quest battle
     */
    function startQuestBattle(stage = 1) {
        const playerTeam = createTeamFromDeck('attack');
        
        if (playerTeam.length === 0) {
            UI.showToast('Set up your attack deck first!', 'warning');
            return;
        }
        
        const energyCost = BATTLE_CONFIG.energyCost.quest;
        const currentEnergy = GameState.get('resources.stamina');
        
        if (currentEnergy < energyCost) {
            UI.showToast(`Need ${energyCost} energy!`, 'warning');
            return;
        }
        
        GameState.decrement('resources.stamina', energyCost);
        
        const enemyCount = Math.min(5, 2 + Math.floor(stage / 2));
        
        startBattle({
            type: BATTLE_TYPES.QUEST,
            playerTeam: playerTeam,
            enemyTeam: generateEnemyTeam(stage, enemyCount, 'quest'),
            enemyInfo: {
                name: `Stage ${stage} Enemies`,
                avatar: '👹',
                level: stage
            },
            rewards: {
                gold: 100 * stage,
                exp: 20 * stage
            },
            stage: stage
        });
    }

    /**
     * Start a boss battle
     */
    function startBossBattle(bossData) {
        const playerTeam = createTeamFromDeck('attack');
        
        if (playerTeam.length === 0) {
            UI.showToast('Set up your attack deck first!', 'warning');
            return;
        }
        
        const bossUnit = {
            id: 'boss_' + Date.now(),
            name: bossData.name || 'Boss',
            portrait: bossData.icon || '👹',
            element: bossData.element || 'dark',
            type: 'boss',
            rarity: 'UR',
            level: bossData.level || 10,
            isPlayer: false,
            
            maxHp: bossData.hp || 50000,
            currentHp: bossData.hp || 50000,
            attack: bossData.attack || 500,
            defense: bossData.defense || 300,
            speed: 80,
            
            critRate: 0.2,
            critDamage: 2.0,
            accuracy: 1.0,
            evasion: 0.1,
            
            skill: bossData.skill || null,
            passive: null,
            buffs: [],
            debuffs: [],
            isAlive: true,
            actionGauge: 0,
            
            damageDealt: 0,
            damageTaken: 0,
            isBoss: true
        };
        
        startBattle({
            type: BATTLE_TYPES.BOSS,
            playerTeam: playerTeam,
            enemyTeam: [bossUnit],
            enemyInfo: {
                name: bossData.name,
                avatar: bossData.icon,
                level: bossData.level
            },
            rewards: bossData.rewards || {
                gold: 5000,
                exp: 500,
                gems: 50
            }
        });
    }

    /**
     * Main battle start
     */
    function startBattle(config) {
        currentBattle = {
            type: config.type,
            turn: 0,
            phase: 'starting',
            playerTeam: config.playerTeam,
            enemyTeam: config.enemyTeam,
            enemyInfo: config.enemyInfo,
            rewards: config.rewards,
            stage: config.stage || 1,
            log: [],
            startTime: Date.now(),
            timeline: []
        };
        
        // Apply passives and synergies
        applyTeamPassives(currentBattle.playerTeam);
        applyTeamPassives(currentBattle.enemyTeam);
        applyTeamSynergies(currentBattle.playerTeam);
        
        // Show battle screen
        showBattleScreen();
        
        // Start battle loop after delay
        setTimeout(() => {
            currentBattle.phase = 'combat';
            runBattleLoop();
        }, 1000);
    }

    /**
     * Apply passive skills to team
     */
    function applyTeamPassives(team) {
        team.forEach(unit => {
            if (unit.passive) {
                const effect = unit.passive.effect;
                
                switch (effect.type) {
                    case 'team_regen':
                        team.forEach(ally => {
                            if (ally.isAlive) {
                                ally.buffs.push({
                                    id: 'regen',
                                    name: 'Regeneration',
                                    type: 'heal_over_time',
                                    value: effect.value,
                                    duration: 999,
                                    source: unit.name
                                });
                            }
                        });
                        break;
                    case 'team_damage_reduction':
                        team.forEach(ally => {
                            ally.buffs.push({
                                id: 'protection',
                                name: 'Protection',
                                type: 'damage_reduction',
                                value: effect.value,
                                duration: 999,
                                source: unit.name
                            });
                        });
                        break;
                    case 'crit_rate':
                        unit.critRate += effect.value;
                        break;
                    case 'atk_per_ally':
                        const aliveAllies = team.filter(a => a.isAlive).length;
                        unit.attack = Math.floor(unit.attack * (1 + effect.value * aliveAllies));
                        break;
                }
            }
        });
    }

    /**
     * Apply deck synergies
     */
    function applyTeamSynergies(team) {
        if (!team[0]?.isPlayer) return;
        
        // Get synergy bonuses from deck module
        if (typeof Deck !== 'undefined') {
            const synergies = Deck.calculateSynergies('attack');
            
            synergies.forEach(syn => {
                team.forEach(unit => {
                    if (syn.bonus.attack) {
                        unit.attack = Math.floor(unit.attack * (1 + syn.bonus.attack));
                    }
                    if (syn.bonus.defense) {
                        unit.defense = Math.floor(unit.defense * (1 + syn.bonus.defense));
                    }
                    if (syn.bonus.hp) {
                        unit.maxHp = Math.floor(unit.maxHp * (1 + syn.bonus.hp));
                        unit.currentHp = unit.maxHp;
                    }
                    if (syn.bonus.critRate) {
                        unit.critRate += syn.bonus.critRate;
                    }
                    if (syn.bonus.allStats) {
                        unit.attack = Math.floor(unit.attack * (1 + syn.bonus.allStats));
                        unit.defense = Math.floor(unit.defense * (1 + syn.bonus.allStats));
                        unit.maxHp = Math.floor(unit.maxHp * (1 + syn.bonus.allStats));
                        unit.currentHp = unit.maxHp;
                    }
                });
            });
        }
    }

    // ==========================================
    // BATTLE LOOP
    // ==========================================

    /**
     * Main battle loop
     */
    function runBattleLoop() {
        if (!currentBattle || currentBattle.phase !== 'combat') return;
        
        battleInterval = setInterval(() => {
            if (isPaused) return;
            
            processTurn();
            
            // Check win/lose conditions
            const result = checkBattleEnd();
            if (result) {
                endBattle(result);
            }
            
        }, BATTLE_CONFIG.turnDelay);
    }

    /**
     * Process a single turn
     */
    function processTurn() {
        currentBattle.turn++;
        
        if (currentBattle.turn > BATTLE_CONFIG.maxTurns) {
            // Timeout - defender wins
            endBattle('timeout');
            return;
        }
        
        // Build action queue based on speed
        const allUnits = [...currentBattle.playerTeam, ...currentBattle.enemyTeam]
            .filter(u => u.isAlive);
        
        // Increment action gauges
        allUnits.forEach(unit => {
            unit.actionGauge += unit.speed;
        });
        
        // Get units ready to act (gauge >= 100)
        const readyUnits = allUnits
            .filter(u => u.actionGauge >= 100)
            .sort((a, b) => b.actionGauge - a.actionGauge);
        
        // Process each ready unit
        readyUnits.forEach(unit => {
            if (!unit.isAlive) return;
            
            unit.actionGauge -= 100;
            
            // Process buffs/debuffs
            processStatusEffects(unit);
            
            // Check if stunned/frozen
            if (hasDebuff(unit, 'stun') || hasDebuff(unit, 'freeze')) {
                logBattleEvent(unit, 'skipped', 'Cannot act!');
                return;
            }
            
            // Determine action (skill or attack)
            const action = determineAction(unit);
            executeAction(unit, action);
        });
        
        // Update UI
        updateBattleUI();
    }

    /**
     * Process status effects
     */
    function processStatusEffects(unit) {
        // Process buffs
        unit.buffs = unit.buffs.filter(buff => {
            buff.duration--;
            
            // Apply effect
            if (buff.type === 'heal_over_time') {
                const healAmount = Math.floor(unit.maxHp * buff.value);
                unit.currentHp = Math.min(unit.maxHp, unit.currentHp + healAmount);
                showDamageNumber(unit, healAmount, 'heal');
            }
            
            return buff.duration > 0;
        });
        
        // Process debuffs
        unit.debuffs = unit.debuffs.filter(debuff => {
            debuff.duration--;
            
            // Apply effect
            if (debuff.type === 'burn' || debuff.type === 'poison') {
                const damage = Math.floor(unit.maxHp * debuff.value);
                unit.currentHp -= damage;
                showDamageNumber(unit, damage, 'dot');
                
                if (unit.currentHp <= 0) {
                    unit.currentHp = 0;
                    unit.isAlive = false;
                }
            }
            
            return debuff.duration > 0;
        });
    }

    /**
     * Check if unit has a debuff
     */
    function hasDebuff(unit, type) {
        return unit.debuffs.some(d => d.type === type);
    }

    /**
     * Determine what action a unit takes
     */
    function determineAction(unit) {
        // Check if skill is available
        if (unit.skill && unit.skill.currentCooldown <= 0) {
            // 70% chance to use skill when available
            if (Math.random() < 0.7) {
                return { type: 'skill', skill: unit.skill };
            }
        }
        
        return { type: 'attack' };
    }

    /**
     * Execute an action
     */
    function executeAction(unit, action) {
        const enemyTeam = unit.isPlayer ? currentBattle.enemyTeam : currentBattle.playerTeam;
        const allyTeam = unit.isPlayer ? currentBattle.playerTeam : currentBattle.enemyTeam;
        
        if (action.type === 'skill') {
            executeSkill(unit, action.skill, enemyTeam, allyTeam);
            unit.skill.currentCooldown = unit.skill.cooldown;
            unit.skillsUsed++;
        } else {
            executeAttack(unit, enemyTeam);
        }
        
        // Reduce cooldowns
        if (unit.skill && unit.skill.currentCooldown > 0) {
            unit.skill.currentCooldown--;
        }
    }

    /**
     * Execute a basic attack
     */
    function executeAttack(attacker, enemyTeam) {
        const target = selectTarget(enemyTeam);
        if (!target) return;
        
        // Calculate damage
        const damage = calculateDamage(attacker, target);
        
        // Apply damage
        applyDamage(target, damage.amount, damage.isCritical);
        
        // Log
        logBattleEvent(attacker, 'attack', `attacks ${target.name}`, {
            target: target,
            damage: damage.amount,
            critical: damage.isCritical
        });
        
        // Visual
        showAttackAnimation(attacker, target, damage);
    }

    /**
     * Execute a skill
     */
    function executeSkill(user, skill, enemyTeam, allyTeam) {
        const effect = skill.effect;
        
        logBattleEvent(user, 'skill', `uses ${skill.name}!`);
        showSkillAnimation(user, skill);
        
        switch (effect.type) {
            case 'damage_stun':
                const stunTarget = selectTarget(enemyTeam);
                if (stunTarget) {
                    const damage = calculateDamage(user, stunTarget, effect.multiplier);
                    applyDamage(stunTarget, damage.amount, damage.isCritical);
                    
                    stunTarget.debuffs.push({
                        id: 'stun',
                        name: 'Stunned',
                        type: 'stun',
                        duration: effect.duration,
                        source: user.name
                    });
                    
                    showDamageNumber(stunTarget, damage.amount, damage.isCritical ? 'critical' : 'damage');
                }
                break;
                
            case 'aoe_damage':
            case 'aoe_damage_burn':
            case 'aoe_damage_freeze':
            case 'aoe_damage_def_break':
                enemyTeam.filter(e => e.isAlive).forEach(target => {
                    const damage = calculateDamage(user, target, effect.multiplier);
                    applyDamage(target, damage.amount, damage.isCritical);
                    showDamageNumber(target, damage.amount, damage.isCritical ? 'critical' : 'damage');
                    
                    // Apply additional effects
                    if (effect.type === 'aoe_damage_burn' || Math.random() < (effect.burnChance || 0)) {
                        target.debuffs.push({
                            id: 'burn',
                            name: 'Burning',
                            type: 'burn',
                            value: 0.05,
                            duration: effect.burnDuration || 2,
                            source: user.name
                        });
                    }
                    
                    if (effect.freezeChance && Math.random() < effect.freezeChance) {
                        target.debuffs.push({
                            id: 'freeze',
                            name: 'Frozen',
                            type: 'freeze',
                            duration: 1,
                            source: user.name
                        });
                    }
                    
                    if (effect.defReduction) {
                        target.debuffs.push({
                            id: 'def_break',
                            name: 'Defense Break',
                            type: 'def_reduction',
                            value: effect.defReduction,
                            duration: 2,
                            source: user.name
                        });
                    }
                });
                break;
                
            case 'heal':
            case 'team_heal_immunity':
                const healTargets = effect.type === 'heal' 
                    ? [selectLowestHpAlly(allyTeam)]
                    : allyTeam.filter(a => a.isAlive);
                    
                healTargets.forEach(target => {
                    if (!target) return;
                    const healAmount = Math.floor(target.maxHp * (effect.healPercent || effect.value || 0.4));
                    target.currentHp = Math.min(target.maxHp, target.currentHp + healAmount);
                    target.healingDone = (target.healingDone || 0) + healAmount;
                    showDamageNumber(target, healAmount, 'heal');
                    
                    if (effect.immunityDuration) {
                        target.buffs.push({
                            id: 'immunity',
                            name: 'Immunity',
                            type: 'immunity',
                            duration: effect.immunityDuration,
                            source: user.name
                        });
                    }
                });
                break;
                
            case 'damage_lifesteal':
                const lsTarget = selectTarget(enemyTeam);
                if (lsTarget) {
                    const damage = calculateDamage(user, lsTarget, effect.multiplier);
                    applyDamage(lsTarget, damage.amount, damage.isCritical);
                    
                    const healAmount = Math.floor(damage.amount * effect.lifesteal);
                    user.currentHp = Math.min(user.maxHp, user.currentHp + healAmount);
                    
                    showDamageNumber(lsTarget, damage.amount, damage.isCritical ? 'critical' : 'damage');
                    showDamageNumber(user, healAmount, 'heal');
                }
                break;
                
            case 'damage_lowest':
            case 'single_guaranteed_crit':
                const lowestTarget = selectLowestHpEnemy(enemyTeam);
                if (lowestTarget) {
                    const isCrit = effect.type === 'single_guaranteed_crit';
                    const damage = calculateDamage(user, lowestTarget, effect.multiplier, isCrit);
                    applyDamage(lowestTarget, damage.amount, true);
                    showDamageNumber(lowestTarget, damage.amount, 'critical');
                }
                break;
                
            case 'taunt_defense':
                user.buffs.push({
                    id: 'taunt',
                    name: 'Taunting',
                    type: 'taunt',
                    duration: effect.duration,
                    source: user.name
                });
                user.defense = Math.floor(user.defense * (1 + effect.defBoost));
                break;
                
            case 'random_multi_hit':
                for (let i = 0; i < effect.hits; i++) {
                    const randomTarget = Utils.randomElement(enemyTeam.filter(e => e.isAlive));
                    if (randomTarget) {
                        const damage = calculateDamage(user, randomTarget, effect.multiplier);
                        applyDamage(randomTarget, damage.amount, damage.isCritical);
                        setTimeout(() => {
                            showDamageNumber(randomTarget, damage.amount, damage.isCritical ? 'critical' : 'damage');
                        }, i * 200);
                    }
                }
                break;
                
            default:
                // Default damage skill
                const defaultTarget = selectTarget(enemyTeam);
                if (defaultTarget) {
                    const damage = calculateDamage(user, defaultTarget, effect.multiplier || 1.5);
                    applyDamage(defaultTarget, damage.amount, damage.isCritical);
                    showDamageNumber(defaultTarget, damage.amount, damage.isCritical ? 'critical' : 'damage');
                }
        }
    }

    /**
     * Select target for attack
     */
    function selectTarget(enemyTeam) {
        const alive = enemyTeam.filter(e => e.isAlive);
        if (alive.length === 0) return null;
        
        // Check for taunt
        const tauntTarget = alive.find(e => e.buffs.some(b => b.type === 'taunt'));
        if (tauntTarget) return tauntTarget;
        
        // Random selection with preference for lower HP
        return Utils.randomElement(alive);
    }

    /**
     * Select lowest HP enemy
     */
    function selectLowestHpEnemy(enemyTeam) {
        const alive = enemyTeam.filter(e => e.isAlive);
        if (alive.length === 0) return null;
        return alive.reduce((min, e) => e.currentHp < min.currentHp ? e : min, alive[0]);
    }

    /**
     * Select lowest HP ally
     */
    function selectLowestHpAlly(allyTeam) {
        const alive = allyTeam.filter(a => a.isAlive);
        if (alive.length === 0) return null;
        return alive.reduce((min, a) => a.currentHp < min.currentHp ? a : min, alive[0]);
    }

    /**
     * Calculate damage
     */
    function calculateDamage(attacker, defender, multiplier = 1, forceCrit = false) {
        // Base damage
        let baseDamage = attacker.attack * multiplier;
        
        // Defense reduction
        const defReduction = defender.defense / (defender.defense + 500);
        baseDamage = baseDamage * (1 - defReduction);
        
        // Check for defense break debuff
        const defBreak = defender.debuffs.find(d => d.type === 'def_reduction');
        if (defBreak) {
            baseDamage = baseDamage * (1 + defBreak.value);
        }
        
        // Element advantage
        const elementMod = getElementModifier(attacker.element, defender.element);
        baseDamage = baseDamage * (1 + elementMod);
        
        // Critical hit
        const isCritical = forceCrit || Math.random() < attacker.critRate;
        if (isCritical) {
            baseDamage = baseDamage * attacker.critDamage;
        }
        
        // Damage reduction buff
        const damageReductionBuff = defender.buffs.find(b => b.type === 'damage_reduction');
        if (damageReductionBuff) {
            baseDamage = baseDamage * (1 - damageReductionBuff.value);
        }
        
        // Random variance (±10%)
        baseDamage = baseDamage * Utils.randomFloat(0.9, 1.1);
        
        const finalDamage = Math.max(1, Math.floor(baseDamage));
        
        // Track damage
        attacker.damageDealt += finalDamage;
        
        return {
            amount: finalDamage,
            isCritical: isCritical,
            elementAdvantage: elementMod > 0
        };
    }

    /**
     * Get element modifier
     */
    function getElementModifier(attackerElement, defenderElement) {
        const chart = ELEMENT_CHART[attackerElement];
        if (!chart) return 0;
        
        if (chart.strong === defenderElement) {
            return BATTLE_CONFIG.elementAdvantage;
        } else if (chart.weak === defenderElement) {
            return BATTLE_CONFIG.elementDisadvantage;
        }
        return 0;
    }

    /**
     * Apply damage to target
     */
    function applyDamage(target, amount, isCritical) {
        // Check for immunity
        if (target.buffs.some(b => b.type === 'immunity')) {
            showDamageNumber(target, 0, 'immune');
            return;
        }
        
        target.currentHp -= amount;
        target.damageTaken += amount;
        
        if (target.currentHp <= 0) {
            target.currentHp = 0;
            target.isAlive = false;
            logBattleEvent(target, 'death', `${target.name} was defeated!`);
        }
    }

    /**
     * Check battle end conditions
     */
    function checkBattleEnd() {
        const playerAlive = currentBattle.playerTeam.some(u => u.isAlive);
        const enemyAlive = currentBattle.enemyTeam.some(u => u.isAlive);
        
        if (!playerAlive) return 'defeat';
        if (!enemyAlive) return 'victory';
        if (currentBattle.turn >= BATTLE_CONFIG.maxTurns) return 'timeout';
        
        return null;
    }

    /**
     * End the battle
     */
    function endBattle(result) {
        clearInterval(battleInterval);
        battleInterval = null;
        currentBattle.phase = 'ended';
        currentBattle.result = result;
        currentBattle.endTime = Date.now();
        
        // Calculate rewards
        if (result === 'victory') {
            giveRewards(currentBattle.rewards);
            updateBattleStats(true);
        } else {
            updateBattleStats(false);
        }
        
        // Show result screen
        setTimeout(() => {
            showBattleResult(result);
        }, 500);
    }

    /**
     * Give rewards
     */
    function giveRewards(rewards) {
        if (!rewards) return;
        
        if (rewards.gold) {
            GameState.addResources({ gold: rewards.gold });
        }
        if (rewards.gems) {
            GameState.addResources({ gems: rewards.gems });
        }
        if (rewards.exp) {
            GameState.increment('player.exp', rewards.exp);
            // Check level up
            const exp = GameState.get('player.exp');
            const expToNext = GameState.get('player.expToNext');
            if (exp >= expToNext) {
                GameState.increment('player.level');
                GameState.set('player.exp', exp - expToNext);
                GameState.set('player.expToNext', Math.floor(expToNext * 1.2));
                UI.showToast('Level Up! 🎉', 'success');
            }
        }
        if (rewards.battlePoints) {
            GameState.increment('battle.battlePoints', rewards.battlePoints);
        }
    }

    /**
     * Update battle statistics
     */
    function updateBattleStats(won) {
        if (currentBattle.type === BATTLE_TYPES.PVP) {
            if (won) {
                GameState.increment('battle.attackWins');
                GameState.increment('statistics.battlesWon');
                GameState.increment('battle.winStreak');
            } else {
                GameState.increment('battle.attackLosses');
                GameState.increment('statistics.battlesLost');
                GameState.set('battle.winStreak', 0);
            }
            
            // Add to battle log
            const log = GameState.get('battle.battleLog') || [];
            log.unshift({
                timestamp: Date.now(),
                opponent: currentBattle.enemyInfo.name,
                result: won ? 'victory' : 'defeat',
                type: currentBattle.type
            });
            GameState.set('battle.battleLog', log.slice(0, 50)); // Keep last 50
        }
        
        if (currentBattle.type === BATTLE_TYPES.QUEST) {
            if (won) {
                GameState.increment('statistics.questsCompleted');
                
                // Progress to next stage
                const currentStage = GameState.get('quest.currentStage') || 1;
                const currentArea = GameState.get('quest.currentArea') || 1;
                
                if (currentBattle.stage === currentStage) {
                    if (currentStage >= 10) {
                        // Move to next area
                        GameState.set('quest.currentArea', currentArea + 1);
                        GameState.set('quest.currentStage', 1);
                        UI.showToast('🎉 New Area Unlocked!', 'success');
                    } else {
                        GameState.set('quest.currentStage', currentStage + 1);
                    }
                }
            }
        }
    }

    // ==========================================
    // BATTLE UI
    // ==========================================

    /**
     * Show battle screen
     */
    function showBattleScreen() {
        const content = `
            <div class="battle-arena">
                <div class="battle-header">
                    <div class="battle-turn">Turn <span id="battle-turn-num">1</span></div>
                    <button class="battle-speed-btn" id="btn-battle-speed">1x</button>
                    <button class="battle-pause-btn" id="btn-battle-pause">⏸️</button>
                </div>
                
                <div class="battle-teams">
                    <!-- Enemy Team -->
                    <div class="battle-team enemy-team">
                        <div class="team-info">
                            <span class="team-avatar">${currentBattle.enemyInfo.avatar}</span>
                            <span class="team-name">${currentBattle.enemyInfo.name}</span>
                        </div>
                        <div class="team-units" id="enemy-units">
                            ${renderTeamUnits(currentBattle.enemyTeam, false)}
                        </div>
                    </div>
                    
                    <div class="battle-vs">⚔️</div>
                    
                    <!-- Player Team -->
                    <div class="battle-team player-team">
                        <div class="team-info">
                            <span class="team-avatar">${GameState.get('player.avatar')}</span>
                            <span class="team-name">${GameState.get('player.name')}</span>
                        </div>
                        <div class="team-units" id="player-units">
                            ${renderTeamUnits(currentBattle.playerTeam, true)}
                        </div>
                    </div>
                </div>
                
                <div class="battle-log-container">
                    <div class="battle-log" id="battle-log"></div>
                </div>
                
                <div class="battle-effects" id="battle-effects"></div>
            </div>
        `;
        
        battleModal = UI.showModal(content, { 
            showClose: false, 
            closeOnOverlay: false,
            className: 'battle-modal'
        });
        
        // Add styles
        addBattleStyles();
        
        // Setup controls
        setupBattleControls();
    }

    /**
     * Render team units
     */
    function renderTeamUnits(team, isPlayer) {
        return team.map((unit, index) => {
            const hpPercent = (unit.currentHp / unit.maxHp) * 100;
            const rarityClass = `rarity-${unit.rarity.toLowerCase()}`;
            
            return `
                <div class="battle-unit ${rarityClass} ${unit.isAlive ? '' : 'dead'}" 
                     id="unit-${isPlayer ? 'player' : 'enemy'}-${index}"
                     data-unit-id="${unit.id}">
                    <div class="unit-portrait">${unit.portrait}</div>
                    <div class="unit-hp-bar">
                        <div class="unit-hp-fill" style="width: ${hpPercent}%"></div>
                    </div>
                    <div class="unit-name">${unit.name.substring(0, 8)}</div>
                    <div class="unit-buffs" id="buffs-${unit.id}"></div>
                </div>
            `;
        }).join('');
    }

    /**
     * Setup battle controls
     */
    function setupBattleControls() {
        const speedBtn = document.getElementById('btn-battle-speed');
        const pauseBtn = document.getElementById('btn-battle-pause');
        
        let speedMultiplier = 1;
        
        if (speedBtn) {
            speedBtn.addEventListener('click', () => {
                speedMultiplier = speedMultiplier === 1 ? 2 : speedMultiplier === 2 ? 3 : 1;
                speedBtn.textContent = `${speedMultiplier}x`;
                
                // Adjust battle speed
                if (battleInterval) {
                    clearInterval(battleInterval);
                    battleInterval = setInterval(() => {
                        if (!isPaused) processTurn();
                        const result = checkBattleEnd();
                        if (result) endBattle(result);
                    }, BATTLE_CONFIG.turnDelay / speedMultiplier);
                }
            });
        }
        
        if (pauseBtn) {
            pauseBtn.addEventListener('click', () => {
                isPaused = !isPaused;
                pauseBtn.textContent = isPaused ? '▶️' : '⏸️';
            });
        }
    }

    /**
     * Update battle UI
     */
    function updateBattleUI() {
        // Update turn number
        const turnNum = document.getElementById('battle-turn-num');
        if (turnNum) turnNum.textContent = currentBattle.turn;
        
        // Update player units
        currentBattle.playerTeam.forEach((unit, index) => {
            updateUnitUI(unit, 'player', index);
        });
        
        // Update enemy units
        currentBattle.enemyTeam.forEach((unit, index) => {
            updateUnitUI(unit, 'enemy', index);
        });
    }

    /**
     * Update single unit UI
     */
    function updateUnitUI(unit, side, index) {
        const unitEl = document.getElementById(`unit-${side}-${index}`);
        if (!unitEl) return;
        
        const hpPercent = (unit.currentHp / unit.maxHp) * 100;
        const hpFill = unitEl.querySelector('.unit-hp-fill');
        
        if (hpFill) {
            hpFill.style.width = `${hpPercent}%`;
            
            if (hpPercent <= 25) {
                hpFill.classList.add('critical');
            } else if (hpPercent <= 50) {
                hpFill.classList.add('low');
            }
        }
        
        if (!unit.isAlive) {
            unitEl.classList.add('dead');
        }
        
        // Update buffs/debuffs display
        const buffsEl = document.getElementById(`buffs-${unit.id}`);
        if (buffsEl) {
            const allEffects = [...unit.buffs, ...unit.debuffs].slice(0, 3);
            buffsEl.innerHTML = allEffects.map(e => {
                const icon = e.type === 'burn' ? '🔥' : 
                            e.type === 'poison' ? '☠️' :
                            e.type === 'stun' ? '💫' :
                            e.type === 'freeze' ? '❄️' :
                            e.type === 'heal_over_time' ? '💚' :
                            e.type === 'immunity' ? '🛡️' :
                            e.type === 'taunt' ? '😤' : '✨';
                return `<span class="buff-icon" title="${e.name}">${icon}</span>`;
            }).join('');
        }
    }

    /**
     * Show attack animation
     */
    function showAttackAnimation(attacker, target, damage) {
        const targetEl = document.querySelector(`[data-unit-id="${target.id}"]`);
        if (targetEl) {
            targetEl.classList.add('hit');
            setTimeout(() => targetEl.classList.remove('hit'), 300);
        }
        
        showDamageNumber(target, damage.amount, damage.isCritical ? 'critical' : 'damage');
    }

    /**
     * Show skill animation
     */
    function showSkillAnimation(user, skill) {
        const userEl = document.querySelector(`[data-unit-id="${user.id}"]`);
        if (userEl) {
            userEl.classList.add('casting');
            setTimeout(() => userEl.classList.remove('casting'), 500);
        }
        
        // Show skill name
        const effectsContainer = document.getElementById('battle-effects');
        if (effectsContainer) {
            const skillText = document.createElement('div');
            skillText.className = 'skill-announce';
            skillText.textContent = skill.name;
            effectsContainer.appendChild(skillText);
            
            setTimeout(() => skillText.remove(), 1500);
        }
    }

    /**
     * Show damage number
     */
    function showDamageNumber(target, amount, type = 'damage') {
        const targetEl = document.querySelector(`[data-unit-id="${target.id}"]`);
        if (!targetEl) return;
        
        const rect = targetEl.getBoundingClientRect();
        const damageEl = document.createElement('div');
        damageEl.className = `battle-damage-number ${type}`;
        
        if (type === 'heal') {
            damageEl.textContent = `+${Utils.formatNumber(amount)}`;
        } else if (type === 'immune') {
            damageEl.textContent = 'IMMUNE';
        } else {
            damageEl.textContent = Utils.formatNumber(amount);
        }
        
        damageEl.style.left = `${rect.left + rect.width / 2}px`;
        damageEl.style.top = `${rect.top}px`;
        
        document.body.appendChild(damageEl);
        
        setTimeout(() => damageEl.remove(), 1200);
    }

    /**
     * Log battle event
     */
    function logBattleEvent(unit, action, message, data = {}) {
        const logEntry = {
            turn: currentBattle.turn,
            unit: unit.name,
            isPlayer: unit.isPlayer,
            action: action,
            message: message,
            data: data,
            timestamp: Date.now()
        };
        
        currentBattle.log.push(logEntry);
        
        // Update log display
        const logContainer = document.getElementById('battle-log');
        if (logContainer) {
            const logEl = document.createElement('div');
            logEl.className = `log-entry ${unit.isPlayer ? 'player' : 'enemy'}`;
            logEl.innerHTML = `<span class="log-unit">${unit.name}</span> ${message}`;
            logContainer.appendChild(logEl);
            logContainer.scrollTop = logContainer.scrollHeight;
        }
    }

    /**
     * Show battle result
     */
    function showBattleResult(result) {
        const isVictory = result === 'victory';
        
        // Calculate total damage dealt
        const totalDamage = currentBattle.playerTeam.reduce((sum, u) => sum + u.damageDealt, 0);
        
        const content = `
            <div class="battle-result ${isVictory ? 'victory' : 'defeat'}">
                <div class="result-icon">${isVictory ? '🏆' : '💀'}</div>
                <h2 class="result-title">${isVictory ? 'VICTORY!' : result === 'timeout' ? 'TIME OUT' : 'DEFEAT'}</h2>
                
                <div class="result-stats">
                    <div class="result-stat">
                        <span class="stat-label">Turns</span>
                        <span class="stat-value">${currentBattle.turn}</span>
                    </div>
                    <div class="result-stat">
                        <span class="stat-label">Damage</span>
                        <span class="stat-value">${Utils.formatNumber(totalDamage)}</span>
                    </div>
                    <div class="result-stat">
                        <span class="stat-label">Survivors</span>
                        <span class="stat-value">${currentBattle.playerTeam.filter(u => u.isAlive).length}/5</span>
                    </div>
                </div>
                
                ${isVictory && currentBattle.rewards ? `
                    <div class="result-rewards">
                        <h3>Rewards</h3>
                        <div class="rewards-list">
                            ${currentBattle.rewards.gold ? `
                                <div class="reward-item">
                                    <span class="reward-icon">💰</span>
                                    <span class="reward-amount">+${Utils.formatNumber(currentBattle.rewards.gold)}</span>
                                </div>
                            ` : ''}
                            ${currentBattle.rewards.exp ? `
                                <div class="reward-item">
                                    <span class="reward-icon">✨</span>
                                    <span class="reward-amount">+${Utils.formatNumber(currentBattle.rewards.exp)} EXP</span>
                                </div>
                            ` : ''}
                            ${currentBattle.rewards.gems ? `
                                <div class="reward-item">
                                    <span class="reward-icon">💎</span>
                                    <span class="reward-amount">+${currentBattle.rewards.gems}</span>
                                </div>
                            ` : ''}
                            ${currentBattle.rewards.battlePoints ? `
                                <div class="reward-item">
                                    <span class="reward-icon">⚔️</span>
                                    <span class="reward-amount">+${currentBattle.rewards.battlePoints} BP</span>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                ` : ''}
                
                <button class="btn btn-primary btn-block" id="btn-battle-close">Continue</button>
            </div>
        `;
        
        // Update modal content
        if (battleModal) {
            const modalContent = battleModal.querySelector('.modal-content');
            if (modalContent) {
                modalContent.innerHTML = content;
            }
        }
        
        // Setup close button
        document.getElementById('btn-battle-close')?.addEventListener('click', () => {
            if (battleModal) {
                UI.hideModal(battleModal);
                battleModal = null;
            }
            currentBattle = null;
        });
        
        Utils.vibrate(isVictory ? [50, 30, 50, 30, 100] : [100, 50, 100]);
    }

    /**
     * Show battle log
     */
    function showBattleLog() {
        const log = GameState.get('battle.battleLog') || [];
        
        if (log.length === 0) {
            UI.showToast('No battle history yet!', 'info');
            return;
        }
        
        const logsHtml = log.slice(0, 20).map(entry => `
            <div class="log-entry-item ${entry.result}">
                <div class="log-entry-info">
                    <span class="log-opponent">${entry.opponent}</span>
                    <span class="log-result ${entry.result}">${entry.result === 'victory' ? '🏆 Victory' : '💀 Defeat'}</span>
                </div>
                <span class="log-time">${Utils.timeAgo(entry.timestamp)}</span>
            </div>
        `).join('');
        
        const content = `
            <div class="battle-log-modal">
                <h2 style="color: #ffd700; text-align: center; margin-bottom: 16px;">📜 Battle History</h2>
                <div class="battle-log-list">${logsHtml}</div>
            </div>
            <style>
                .battle-log-list { display: flex; flex-direction: column; gap: 8px; max-height: 400px; overflow-y: auto; }
                .log-entry-item { display: flex; justify-content: space-between; align-items: center; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px; border-left: 3px solid; }
                .log-entry-item.victory { border-color: #22c55e; }
                .log-entry-item.defeat { border-color: #ef4444; }
                .log-entry-info { display: flex; flex-direction: column; gap: 2px; }
                .log-opponent { font-weight: bold; color: #fff; }
                .log-result { font-size: 12px; }
                .log-result.victory { color: #22c55e; }
                .log-result.defeat { color: #ef4444; }
                .log-time { font-size: 11px; color: #666; }
            </style>
        `;
        
        UI.showModal(content);
    }

    /**
     * Add battle styles
     */
    function addBattleStyles() {
        if (document.getElementById('battle-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'battle-styles';
        style.textContent = `
            .battle-modal .modal-container {
                width: 95%;
                max-width: 420px;
                max-height: 90vh;
                overflow: hidden;
            }
            .battle-modal .modal-content {
                padding: 0;
            }
            .battle-arena {
                background: linear-gradient(180deg, #1a0a2e 0%, #0f0f23 100%);
                min-height: 500px;
                position: relative;
                overflow: hidden;
            }
            .battle-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px 16px;
                background: rgba(0,0,0,0.4);
                border-bottom: 1px solid #6b3fa0;
            }
            .battle-turn {
                font-size: 14px;
                font-weight: bold;
                color: #ffd700;
            }
            .battle-speed-btn, .battle-pause-btn {
                padding: 6px 12px;
                background: rgba(107, 63, 160, 0.5);
                border: 1px solid #8b5fc0;
                border-radius: 6px;
                color: #fff;
                font-size: 12px;
                cursor: pointer;
            }
            .battle-teams {
                padding: 16px;
            }
            .battle-team {
                margin-bottom: 12px;
            }
            .team-info {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-bottom: 8px;
            }
            .team-avatar {
                font-size: 20px;
            }
            .team-name {
                font-size: 14px;
                font-weight: bold;
                color: #ffd700;
            }
            .enemy-team .team-name {
                color: #ff6b6b;
            }
            .team-units {
                display: flex;
                gap: 6px;
                justify-content: center;
            }
            .battle-unit {
                width: 58px;
                padding: 6px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border-radius: 8px;
                border: 2px solid #5d3b8e;
                text-align: center;
                transition: all 0.2s ease;
                position: relative;
            }
            .battle-unit.rarity-n { border-color: #808080; }
            .battle-unit.rarity-r { border-color: #2ecc71; }
            .battle-unit.rarity-sr { border-color: #3498db; }
            .battle-unit.rarity-ssr { border-color: #9b59b6; }
            .battle-unit.rarity-ur { border-color: #f39c12; }
            .battle-unit.dead {
                opacity: 0.3;
                filter: grayscale(1);
            }
            .battle-unit.hit {
                animation: unitHit 0.3s ease;
            }
            .battle-unit.casting {
                animation: unitCast 0.5s ease;
            }
            @keyframes unitHit {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-5px); background: rgba(255,0,0,0.3); }
                75% { transform: translateX(5px); }
            }
            @keyframes unitCast {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.1); box-shadow: 0 0 20px rgba(255,215,0,0.8); }
            }
            .unit-portrait {
                font-size: 28px;
                margin-bottom: 4px;
            }
            .unit-hp-bar {
                height: 6px;
                background: rgba(0,0,0,0.5);
                border-radius: 3px;
                overflow: hidden;
                margin-bottom: 4px;
            }
            .unit-hp-fill {
                height: 100%;
                background: linear-gradient(90deg, #22c55e 0%, #4ade80 100%);
                border-radius: 3px;
                transition: width 0.3s ease;
            }
            .unit-hp-fill.low {
                background: linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%);
            }
            .unit-hp-fill.critical {
                background: linear-gradient(90deg, #ef4444 0%, #f87171 100%);
                animation: hpPulse 1s infinite;
            }
            @keyframes hpPulse {
                0%, 100% { opacity: 1; }
                50% { opacity: 0.6; }
            }
            .unit-name {
                font-size: 9px;
                color: #a0a0a0;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .unit-buffs {
                display: flex;
                gap: 2px;
                justify-content: center;
                margin-top: 4px;
                min-height: 16px;
            }
            .buff-icon {
                font-size: 10px;
            }
            .battle-vs {
                text-align: center;
                font-size: 32px;
                padding: 8px;
            }
            .battle-log-container {
                padding: 0 16px 16px;
            }
            .battle-log {
                height: 100px;
                background: rgba(0,0,0,0.4);
                border-radius: 8px;
                padding: 8px;
                overflow-y: auto;
                font-size: 11px;
            }
            .log-entry {
                padding: 4px 0;
                border-bottom: 1px solid rgba(255,255,255,0.1);
            }
            .log-entry.player .log-unit { color: #4ade80; }
            .log-entry.enemy .log-unit { color: #f87171; }
            .battle-effects {
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                pointer-events: none;
                overflow: hidden;
            }
            .skill-announce {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                font-size: 24px;
                font-weight: bold;
                color: #ffd700;
                text-shadow: 0 0 20px rgba(255,215,0,0.8), 2px 2px 4px rgba(0,0,0,0.8);
                animation: skillAnnounce 1.5s ease-out forwards;
            }
            @keyframes skillAnnounce {
                0% { opacity: 0; transform: translate(-50%, -50%) scale(0.5); }
                20% { opacity: 1; transform: translate(-50%, -50%) scale(1.2); }
                80% { opacity: 1; }
                100% { opacity: 0; transform: translate(-50%, -50%) scale(1) translateY(-30px); }
            }
            .battle-damage-number {
                position: fixed;
                font-size: 20px;
                font-weight: bold;
                color: #fff;
                text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
                animation: damageFloat 1.2s ease-out forwards;
                pointer-events: none;
                z-index: 9999;
            }
            .battle-damage-number.critical {
                font-size: 28px;
                color: #ff4444;
            }
            .battle-damage-number.heal {
                color: #4ade80;
            }
            .battle-damage-number.dot {
                font-size: 16px;
                color: #f59e0b;
            }
            .battle-damage-number.immune {
                font-size: 16px;
                color: #60a5fa;
            }
            @keyframes damageFloat {
                0% { opacity: 1; transform: translateY(0) scale(0.5); }
                20% { transform: translateY(-20px) scale(1.2); }
                100% { opacity: 0; transform: translateY(-60px) scale(0.8); }
            }
            .battle-result {
                padding: 24px;
                text-align: center;
            }
            .result-icon {
                font-size: 64px;
                margin-bottom: 12px;
            }
            .result-title {
                font-size: 28px;
                font-weight: bold;
                margin-bottom: 20px;
            }
            .battle-result.victory .result-title {
                color: #22c55e;
                text-shadow: 0 0 20px rgba(34, 197, 94, 0.5);
            }
            .battle-result.defeat .result-title {
                color: #ef4444;
                text-shadow: 0 0 20px rgba(239, 68, 68, 0.5);
            }
            .result-stats {
                display: flex;
                justify-content: space-around;
                margin-bottom: 20px;
                padding: 16px;
                background: rgba(0,0,0,0.3);
                border-radius: 12px;
            }
            .result-stat {
                text-align: center;
            }
            .result-stat .stat-label {
                display: block;
                font-size: 11px;
                color: #a0a0a0;
                margin-bottom: 4px;
            }
            .result-stat .stat-value {
                font-size: 18px;
                font-weight: bold;
                color: #ffd700;
            }
            .result-rewards {
                background: rgba(0,0,0,0.3);
                border-radius: 12px;
                padding: 16px;
                margin-bottom: 20px;
            }
            .result-rewards h3 {
                font-size: 14px;
                color: #ffd700;
                margin-bottom: 12px;
            }
            .rewards-list {
                display: flex;
                justify-content: center;
                gap: 16px;
                flex-wrap: wrap;
            }
            .reward-item {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .reward-icon {
                font-size: 20px;
            }
            .reward-amount {
                font-size: 14px;
                font-weight: bold;
                color: #4ade80;
            }
        `;
        document.head.appendChild(style);
    }

    // Public API
    return {
        init,
        startPvPBattle,
        startQuestBattle,
        startBossBattle,
        BATTLE_TYPES,
        BATTLE_CONFIG
    };
})();
