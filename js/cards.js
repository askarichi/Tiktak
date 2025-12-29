/**
 * Cards Module
 * Complete card system with data model, database, and rendering
 */
const Cards = (function() {
    
    // ==========================================
    // CARD CONSTANTS
    // ==========================================
    
    const RARITIES = {
        N: { name: 'Normal', color: '#808080', multiplier: 1.0, maxStars: 3 },
        R: { name: 'Rare', color: '#2ecc71', multiplier: 1.3, maxStars: 4 },
        SR: { name: 'Super Rare', color: '#3498db', multiplier: 1.6, maxStars: 5 },
        SSR: { name: 'Super Super Rare', color: '#9b59b6', multiplier: 2.0, maxStars: 5 },
        UR: { name: 'Ultra Rare', color: '#f39c12', multiplier: 2.5, maxStars: 5 }
    };

    const ELEMENTS = {
        fire: { name: 'Fire', emoji: '🔥', color: '#e74c3c', strong: 'wind', weak: 'water' },
        water: { name: 'Water', emoji: '💧', color: '#3498db', strong: 'fire', weak: 'earth' },
        earth: { name: 'Earth', emoji: '🌍', color: '#8b4513', strong: 'water', weak: 'wind' },
        wind: { name: 'Wind', emoji: '💨', color: '#1abc9c', strong: 'earth', weak: 'fire' },
        light: { name: 'Light', emoji: '✨', color: '#f1c40f', strong: 'dark', weak: 'dark' },
        dark: { name: 'Dark', emoji: '🌙', color: '#8e44ad', strong: 'light', weak: 'light' }
    };

    const REALMS = ['I', 'II', 'III', 'IV', 'V'];

    const CARD_TYPES = {
        warrior: { name: 'Warrior', emoji: '⚔️', statBonus: 'attack' },
        mage: { name: 'Mage', emoji: '🔮', statBonus: 'attack' },
        tank: { name: 'Tank', emoji: '🛡️', statBonus: 'defense' },
        healer: { name: 'Healer', emoji: '💚', statBonus: 'hp' },
        assassin: { name: 'Assassin', emoji: '🗡️', statBonus: 'attack' },
        support: { name: 'Support', emoji: '📿', statBonus: 'defense' }
    };

    // ==========================================
    // CARD DATABASE - Template Cards
    // ==========================================
    
    const CardDatabase = {
        // Normal (N) Cards
        'n_goblin': {
            id: 'n_goblin',
            name: 'Goblin Scout',
            rarity: 'N',
            element: 'earth',
            type: 'warrior',
            portrait: '👺',
            baseAttack: 80,
            baseDefense: 40,
            baseHp: 200,
            description: 'A sneaky goblin that scouts enemy positions.',
            skills: {
                passive: {
                    id: 'scavenger',
                    name: 'Scavenger',
                    description: 'Gains 5% more gold from battles.',
                    effect: { type: 'gold_bonus', value: 0.05 }
                },
                active: null
            }
        },
        'n_slime': {
            id: 'n_slime',
            name: 'Blue Slime',
            rarity: 'N',
            element: 'water',
            type: 'tank',
            portrait: '🫠',
            baseAttack: 50,
            baseDefense: 70,
            baseHp: 250,
            description: 'A bouncy slime that absorbs damage.',
            skills: {
                passive: {
                    id: 'absorb',
                    name: 'Absorb',
                    description: 'Reduces incoming damage by 3%.',
                    effect: { type: 'damage_reduction', value: 0.03 }
                },
                active: null
            }
        },
        'n_imp': {
            id: 'n_imp',
            name: 'Fire Imp',
            rarity: 'N',
            element: 'fire',
            type: 'mage',
            portrait: '😈',
            baseAttack: 90,
            baseDefense: 30,
            baseHp: 180,
            description: 'A mischievous imp that throws fireballs.',
            skills: {
                passive: {
                    id: 'burn',
                    name: 'Burn',
                    description: 'Attacks have 10% chance to burn enemies.',
                    effect: { type: 'burn_chance', value: 0.10 }
                },
                active: null
            }
        },
        'n_sprite': {
            id: 'n_sprite',
            name: 'Wind Sprite',
            rarity: 'N',
            element: 'wind',
            type: 'support',
            portrait: '🧚',
            baseAttack: 60,
            baseDefense: 50,
            baseHp: 190,
            description: 'A gentle sprite that aids allies.',
            skills: {
                passive: {
                    id: 'swift',
                    name: 'Swift',
                    description: 'Increases team speed by 2%.',
                    effect: { type: 'team_speed', value: 0.02 }
                },
                active: null
            }
        },

        // Rare (R) Cards
        'r_knight': {
            id: 'r_knight',
            name: 'Iron Knight',
            rarity: 'R',
            element: 'earth',
            type: 'warrior',
            portrait: '🧑‍✈️',
            baseAttack: 150,
            baseDefense: 120,
            baseHp: 400,
            description: 'A stalwart knight clad in iron armor.',
            skills: {
                passive: {
                    id: 'iron_will',
                    name: 'Iron Will',
                    description: 'Cannot be stunned.',
                    effect: { type: 'stun_immune', value: true }
                },
                active: {
                    id: 'shield_bash',
                    name: 'Shield Bash',
                    description: 'Deals 120% ATK damage and stuns for 1 turn.',
                    cooldown: 3,
                    effect: { type: 'damage_stun', multiplier: 1.2, duration: 1 }
                }
            }
        },
        'r_archer': {
            id: 'r_archer',
            name: 'Forest Archer',
            rarity: 'R',
            element: 'wind',
            type: 'assassin',
            portrait: '🏹',
            baseAttack: 180,
            baseDefense: 80,
            baseHp: 350,
            description: 'A skilled archer from the ancient forest.',
            skills: {
                passive: {
                    id: 'precision',
                    name: 'Precision',
                    description: 'Critical rate increased by 10%.',
                    effect: { type: 'crit_rate', value: 0.10 }
                },
                active: {
                    id: 'piercing_shot',
                    name: 'Piercing Shot',
                    description: 'Deals 150% ATK damage, ignores 30% DEF.',
                    cooldown: 4,
                    effect: { type: 'damage_pen', multiplier: 1.5, penetration: 0.3 }
                }
            }
        },
        'r_mage': {
            id: 'r_mage',
            name: 'Flame Mage',
            rarity: 'R',
            element: 'fire',
            type: 'mage',
            portrait: '🧙',
            baseAttack: 200,
            baseDefense: 60,
            baseHp: 320,
            description: 'A mage who has mastered fire magic.',
            skills: {
                passive: {
                    id: 'fire_mastery',
                    name: 'Fire Mastery',
                    description: 'Fire damage increased by 15%.',
                    effect: { type: 'element_damage', element: 'fire', value: 0.15 }
                },
                active: {
                    id: 'fireball',
                    name: 'Fireball',
                    description: 'Deals 140% ATK fire damage to all enemies.',
                    cooldown: 4,
                    effect: { type: 'aoe_damage', multiplier: 1.4, element: 'fire' }
                }
            }
        },
        'r_priest': {
            id: 'r_priest',
            name: 'Holy Priest',
            rarity: 'R',
            element: 'light',
            type: 'healer',
            portrait: '🧑‍⚕️',
            baseAttack: 100,
            baseDefense: 100,
            baseHp: 420,
            description: 'A devoted priest who channels holy light.',
            skills: {
                passive: {
                    id: 'blessing',
                    name: 'Blessing',
                    description: 'Heals all allies for 3% HP each turn.',
                    effect: { type: 'team_regen', value: 0.03 }
                },
                active: {
                    id: 'divine_heal',
                    name: 'Divine Heal',
                    description: 'Heals one ally for 40% of their max HP.',
                    cooldown: 3,
                    effect: { type: 'heal', value: 0.4 }
                }
            }
        },
        'r_wolf': {
            id: 'r_wolf',
            name: 'Shadow Wolf',
            rarity: 'R',
            element: 'dark',
            type: 'assassin',
            portrait: '🐺',
            baseAttack: 190,
            baseDefense: 70,
            baseHp: 340,
            description: 'A wolf born from shadows.',
            skills: {
                passive: {
                    id: 'pack_hunter',
                    name: 'Pack Hunter',
                    description: 'Gains 5% ATK for each ally alive.',
                    effect: { type: 'atk_per_ally', value: 0.05 }
                },
                active: {
                    id: 'shadow_bite',
                    name: 'Shadow Bite',
                    description: 'Deals 160% ATK damage, heals for 30% of damage dealt.',
                    cooldown: 3,
                    effect: { type: 'damage_lifesteal', multiplier: 1.6, lifesteal: 0.3 }
                }
            }
        },

        // Super Rare (SR) Cards
        'sr_dragon_knight': {
            id: 'sr_dragon_knight',
            name: 'Dragon Knight',
            rarity: 'SR',
            element: 'fire',
            type: 'warrior',
            portrait: '🐲',
            baseAttack: 320,
            baseDefense: 200,
            baseHp: 650,
            description: 'A legendary knight bonded with a dragon.',
            skills: {
                passive: {
                    id: 'dragon_blood',
                    name: 'Dragon Blood',
                    description: 'Immune to burn. Fire damage increased by 20%.',
                    effect: { type: 'burn_immune_fire_boost', value: 0.20 }
                },
                active: {
                    id: 'dragon_breath',
                    name: 'Dragon Breath',
                    description: 'Deals 180% ATK fire damage to all enemies, burns for 2 turns.',
                    cooldown: 5,
                    effect: { type: 'aoe_damage_burn', multiplier: 1.8, burnDuration: 2 }
                }
            }
        },
        'sr_ice_queen': {
            id: 'sr_ice_queen',
            name: 'Ice Queen',
            rarity: 'SR',
            element: 'water',
            type: 'mage',
            portrait: '👸',
            baseAttack: 350,
            baseDefense: 150,
            baseHp: 550,
            description: 'The frozen monarch of the northern realm.',
            skills: {
                passive: {
                    id: 'frost_aura',
                    name: 'Frost Aura',
                    description: 'Enemies have 15% reduced speed.',
                    effect: { type: 'enemy_slow', value: 0.15 }
                },
                active: {
                    id: 'blizzard',
                    name: 'Blizzard',
                    description: 'Deals 200% ATK water damage to all enemies, 30% chance to freeze.',
                    cooldown: 5,
                    effect: { type: 'aoe_damage_freeze', multiplier: 2.0, freezeChance: 0.3 }
                }
            }
        },
        'sr_guardian': {
            id: 'sr_guardian',
            name: 'Stone Guardian',
            rarity: 'SR',
            element: 'earth',
            type: 'tank',
            portrait: '🗿',
            baseAttack: 200,
            baseDefense: 400,
            baseHp: 800,
            description: 'An ancient stone construct that guards sacred places.',
            skills: {
                passive: {
                    id: 'fortify',
                    name: 'Fortify',
                    description: 'Takes 25% less damage when HP is below 50%.',
                    effect: { type: 'low_hp_defense', threshold: 0.5, value: 0.25 }
                },
                active: {
                    id: 'stone_wall',
                    name: 'Stone Wall',
                    description: 'Taunts all enemies for 2 turns, gains 50% DEF.',
                    cooldown: 4,
                    effect: { type: 'taunt_defense', duration: 2, defBoost: 0.5 }
                }
            }
        },
        'sr_storm_lord': {
            id: 'sr_storm_lord',
            name: 'Storm Lord',
            rarity: 'SR',
            element: 'wind',
            type: 'mage',
            portrait: '⚡',
            baseAttack: 380,
            baseDefense: 130,
            baseHp: 520,
            description: 'Master of lightning and thunder.',
            skills: {
                passive: {
                    id: 'static',
                    name: 'Static Charge',
                    description: 'Each attack has 20% chance to chain to another enemy.',
                    effect: { type: 'chain_lightning', chance: 0.2 }
                },
                active: {
                    id: 'thunderstorm',
                    name: 'Thunderstorm',
                    description: 'Deals 170% ATK to random enemies 4 times.',
                    cooldown: 5,
                    effect: { type: 'random_multi_hit', multiplier: 1.7, hits: 4 }
                }
            }
        },
        'sr_valkyrie': {
            id: 'sr_valkyrie',
            name: 'Valkyrie',
            rarity: 'SR',
            element: 'light',
            type: 'warrior',
            portrait: '👼',
            baseAttack: 300,
            baseDefense: 220,
            baseHp: 600,
            description: 'A divine warrior who guides fallen heroes.',
            skills: {
                passive: {
                    id: 'divine_grace',
                    name: 'Divine Grace',
                    description: 'Revives once with 30% HP when killed.',
                    effect: { type: 'revive', value: 0.3 }
                },
                active: {
                    id: 'judgment',
                    name: 'Divine Judgment',
                    description: 'Deals 220% ATK light damage to lowest HP enemy.',
                    cooldown: 4,
                    effect: { type: 'damage_lowest', multiplier: 2.2 }
                }
            }
        },

        // Super Super Rare (SSR) Cards
        'ssr_demon_lord': {
            id: 'ssr_demon_lord',
            name: 'Demon Lord',
            rarity: 'SSR',
            element: 'dark',
            type: 'warrior',
            portrait: '👿',
            baseAttack: 550,
            baseDefense: 350,
            baseHp: 1000,
            description: 'The supreme ruler of the demon realm.',
            skills: {
                passive: {
                    id: 'demon_might',
                    name: 'Demon Might',
                    description: 'ATK increases by 10% for each enemy killed.',
                    effect: { type: 'atk_on_kill', value: 0.10 }
                },
                active: {
                    id: 'hellfire',
                    name: 'Hellfire Eruption',
                    description: 'Deals 250% ATK dark damage to all enemies, reduces healing by 50%.',
                    cooldown: 6,
                    effect: { type: 'aoe_damage_heal_reduce', multiplier: 2.5, healReduction: 0.5 }
                }
            }
        },
        'ssr_phoenix': {
            id: 'ssr_phoenix',
            name: 'Eternal Phoenix',
            rarity: 'SSR',
            element: 'fire',
            type: 'mage',
            portrait: '🦅',
            baseAttack: 600,
            baseDefense: 280,
            baseHp: 900,
            description: 'A legendary bird of fire that never truly dies.',
            skills: {
                passive: {
                    id: 'rebirth',
                    name: 'Rebirth',
                    description: 'Upon death, revives with full HP after 2 turns (once per battle).',
                    effect: { type: 'delayed_revive', delay: 2, hpPercent: 1.0 }
                },
                active: {
                    id: 'inferno',
                    name: 'Inferno',
                    description: 'Deals 300% ATK fire damage. Damage increases by 50% if target is burning.',
                    cooldown: 5,
                    effect: { type: 'damage_burn_bonus', multiplier: 3.0, burnBonus: 0.5 }
                }
            }
        },
        'ssr_leviathan': {
            id: 'ssr_leviathan',
            name: 'Leviathan',
            rarity: 'SSR',
            element: 'water',
            type: 'tank',
            portrait: '🐋',
            baseAttack: 400,
            baseDefense: 500,
            baseHp: 1300,
            description: 'The ancient sea monster of unfathomable power.',
            skills: {
                passive: {
                    id: 'deep_sea',
                    name: 'Abyssal Presence',
                    description: 'Reduces all enemy ATK by 15%.',
                    effect: { type: 'enemy_atk_reduce', value: 0.15 }
                },
                active: {
                    id: 'tidal_wave',
                    name: 'Tidal Wave',
                    description: 'Deals 200% ATK water damage to all enemies, reduces their DEF by 30%.',
                    cooldown: 5,
                    effect: { type: 'aoe_damage_def_break', multiplier: 2.0, defReduction: 0.3 }
                }
            }
        },
        'ssr_archangel': {
            id: 'ssr_archangel',
            name: 'Archangel Michael',
            rarity: 'SSR',
            element: 'light',
            type: 'healer',
            portrait: '😇',
            baseAttack: 350,
            baseDefense: 400,
            baseHp: 1100,
            description: 'The supreme angel of justice and protection.',
            skills: {
                passive: {
                    id: 'sanctuary',
                    name: 'Sanctuary',
                    description: 'All allies take 10% less damage.',
                    effect: { type: 'team_damage_reduction', value: 0.10 }
                },
                active: {
                    id: 'divine_intervention',
                    name: 'Divine Intervention',
                    description: 'Heals all allies for 50% HP and grants immunity for 1 turn.',
                    cooldown: 6,
                    effect: { type: 'team_heal_immunity', healPercent: 0.5, immunityDuration: 1 }
                }
            }
        },

        // Ultra Rare (UR) Cards
        'ur_bahamut': {
            id: 'ur_bahamut',
            name: 'Bahamut, Dragon King',
            rarity: 'UR',
            element: 'dark',
            type: 'warrior',
            portrait: '🐉',
            baseAttack: 800,
            baseDefense: 500,
            baseHp: 1500,
            description: 'The legendary Dragon King who rules over all dragonkind.',
            skills: {
                passive: {
                    id: 'dragon_emperor',
                    name: 'Dragon Emperor',
                    description: 'All dragon allies gain 25% ATK and DEF. Immune to all debuffs.',
                    effect: { type: 'dragon_buff_debuff_immune', atkBuff: 0.25, defBuff: 0.25 }
                },
                active: {
                    id: 'apocalypse',
                    name: 'Apocalypse Breath',
                    description: 'Deals 400% ATK damage to all enemies. Ignores 50% DEF.',
                    cooldown: 7,
                    effect: { type: 'aoe_damage_pen', multiplier: 4.0, penetration: 0.5 }
                }
            }
        },
        'ur_odin': {
            id: 'ur_odin',
            name: 'Odin, Allfather',
            rarity: 'UR',
            element: 'wind',
            type: 'mage',
            portrait: '🧙‍♂️',
            baseAttack: 750,
            baseDefense: 450,
            baseHp: 1400,
            description: 'The supreme god of wisdom, war, and magic.',
            skills: {
                passive: {
                    id: 'allseeing',
                    name: 'All-Seeing Eye',
                    description: 'Cannot miss. Critical damage increased by 50%.',
                    effect: { type: 'no_miss_crit_boost', critBoost: 0.5 }
                },
                active: {
                    id: 'gungnir',
                    name: 'Gungnir',
                    description: 'Deals 500% ATK damage to one enemy. Always criticals.',
                    cooldown: 6,
                    effect: { type: 'single_guaranteed_crit', multiplier: 5.0 }
                }
            }
        },
        'ur_gaia': {
            id: 'ur_gaia',
            name: 'Gaia, Earth Mother',
            rarity: 'UR',
            element: 'earth',
            type: 'support',
            portrait: '🌍',
            baseAttack: 500,
            baseDefense: 600,
            baseHp: 1800,
            description: 'The primordial goddess of the Earth itself.',
            skills: {
                passive: {
                    id: 'nature_blessing',
                    name: 'Nature\'s Blessing',
                    description: 'All allies regenerate 8% HP per turn.',
                    effect: { type: 'team_regen', value: 0.08 }
                },
                active: {
                    id: 'genesis',
                    name: 'Genesis',
                    description: 'Fully heals all allies and cleanses all debuffs.',
                    cooldown: 8,
                    effect: { type: 'team_full_heal_cleanse' }
                }
            }
        }
    };

    // ==========================================
    // CARD FUNCTIONS
    // ==========================================

    /**
     * Get card template from database
     */
    function getCardTemplate(templateId) {
        return CardDatabase[templateId] || null;
    }

    /**
     * Get all card templates
     */
    function getAllTemplates() {
        return Object.values(CardDatabase);
    }

    /**
     * Get templates by rarity
     */
    function getTemplatesByRarity(rarity) {
        return Object.values(CardDatabase).filter(card => card.rarity === rarity);
    }

    /**
     * Create a new card instance from template
     */
    function createCard(templateId, options = {}) {
        const template = CardDatabase[templateId];
        if (!template) {
            console.error(`[Cards] Template not found: ${templateId}`);
            return null;
        }

        const rarityData = RARITIES[template.rarity];
        const stars = options.stars || 1;
        const level = options.level || 1;
        const realm = options.realm || 'I';

        // Calculate stats based on level, stars, and rarity
        const starMultiplier = 1 + (stars - 1) * 0.15;
        const levelMultiplier = 1 + (level - 1) * 0.05;
        const realmMultiplier = 1 + (REALMS.indexOf(realm)) * 0.25;

        const totalMultiplier = rarityData.multiplier * starMultiplier * levelMultiplier * realmMultiplier;

        const card = {
            id: Utils.generateId(),
            templateId: template.id,
            name: template.name,
            rarity: template.rarity,
            element: template.element,
            type: template.type,
            portrait: template.portrait,
            description: template.description,
            
            // Progression
            level: level,
            exp: 0,
            expToNext: calculateExpToNext(level, template.rarity),
            stars: stars,
            maxStars: rarityData.maxStars,
            realm: realm,
            
            // Calculated stats
            attack: Math.floor(template.baseAttack * totalMultiplier),
            defense: Math.floor(template.baseDefense * totalMultiplier),
            hp: Math.floor(template.baseHp * totalMultiplier),
            
            // Base stats (for recalculation)
            baseAttack: template.baseAttack,
            baseDefense: template.baseDefense,
            baseHp: template.baseHp,
            
            // Skills
            skill: template.skills.active ? {
                id: template.skills.active.id,
                name: template.skills.active.name,
                description: template.skills.active.description,
                cooldown: template.skills.active.cooldown,
                effect: template.skills.active.effect
            } : null,
            
            passive: template.skills.passive ? {
                id: template.skills.passive.id,
                name: template.skills.passive.name,
                description: template.skills.passive.description,
                effect: template.skills.passive.effect
            } : null,
            
            // Metadata
            obtained: Date.now(),
            locked: false,
            favorite: false
        };

        return card;
    }

    /**
     * Calculate experience needed for next level
     */
    function calculateExpToNext(level, rarity) {
        const rarityMultiplier = {
            'N': 1.0,
            'R': 1.2,
            'SR': 1.5,
            'SSR': 2.0,
            'UR': 2.5
        };
        return Math.floor(100 * level * rarityMultiplier[rarity]);
    }

    /**
     * Recalculate card stats (after level up, star up, etc.)
     */
    function recalculateStats(card) {
        const rarityData = RARITIES[card.rarity];
        const starMultiplier = 1 + (card.stars - 1) * 0.15;
        const levelMultiplier = 1 + (card.level - 1) * 0.05;
        const realmMultiplier = 1 + (REALMS.indexOf(card.realm)) * 0.25;

        const totalMultiplier = rarityData.multiplier * starMultiplier * levelMultiplier * realmMultiplier;

        card.attack = Math.floor(card.baseAttack * totalMultiplier);
        card.defense = Math.floor(card.baseDefense * totalMultiplier);
        card.hp = Math.floor(card.baseHp * totalMultiplier);

        return card;
    }

    /**
     * Add experience to card
     */
    function addExp(card, amount) {
        card.exp += amount;
        let levelsGained = 0;

        while (card.exp >= card.expToNext && card.level < getMaxLevel(card.rarity)) {
            card.exp -= card.expToNext;
            card.level++;
            card.expToNext = calculateExpToNext(card.level, card.rarity);
            levelsGained++;
        }

        if (levelsGained > 0) {
            recalculateStats(card);
        }

        return levelsGained;
    }

    /**
     * Get max level for rarity
     */
    function getMaxLevel(rarity) {
        const maxLevels = { 'N': 30, 'R': 40, 'SR': 50, 'SSR': 60, 'UR': 70 };
        return maxLevels[rarity] || 30;
    }

    /**
     * Get card by ID from player's collection
     */
    function getCardById(cardId) {
        const cards = GameState.get('cards') || [];
        return cards.find(c => c.id === cardId);
    }

    /**
     * Add card to player's collection
     */
    function addCardToCollection(card) {
        const cards = GameState.get('cards') || [];
        cards.push(card);
        GameState.set('cards', cards);
        GameState.increment('statistics.cardsCollected');
        return card;
    }

    /**
     * Remove card from player's collection
     */
    function removeCardFromCollection(cardId) {
        const cards = GameState.get('cards') || [];
        const index = cards.findIndex(c => c.id === cardId);
        
        if (index > -1) {
            cards.splice(index, 1);
            GameState.set('cards', cards);
            
            // Also remove from decks
            ['attack', 'defense'].forEach(deckType => {
                const deck = GameState.get(`decks.${deckType}.cards`) || [];
                const deckIndex = deck.indexOf(cardId);
                if (deckIndex > -1) {
                    deck.splice(deckIndex, 1);
                    GameState.set(`decks.${deckType}.cards`, deck);
                }
            });
            
            return true;
        }
        return false;
    }

    /**
     * Update a card in the collection
     */
    function updateCard(card) {
        const cards = GameState.get('cards') || [];
        const index = cards.findIndex(c => c.id === card.id);
        
        if (index > -1) {
            cards[index] = card;
            GameState.set('cards', cards);
            return true;
        }
        return false;
    }

    /**
     * Get all cards from player's collection
     */
    function getAllCards() {
        return GameState.get('cards') || [];
    }

    /**
     * Get cards by rarity from player's collection
     */
    function getCardsByRarity(rarity) {
        const cards = getAllCards();
        return cards.filter(c => c.rarity === rarity);
    }

    /**
     * Get cards by element from player's collection
     */
    function getCardsByElement(element) {
        const cards = getAllCards();
        return cards.filter(c => c.element === element);
    }

    // ==========================================
    // CARD RENDERING
    // ==========================================

    /**
     * Create a card element for display
     */
    function createCardElement(card, options = {}) {
        const defaults = {
            size: 'normal', // 'small', 'normal', 'large'
            showLevel: true,
            showStats: true,
            showElement: true,
            selectable: false,
            selected: false,
            onClick: null
        };
        const opts = { ...defaults, ...options };

        const rarityData = RARITIES[card.rarity];
        const elementData = ELEMENTS[card.element];

        // Size classes
        const sizeClasses = {
            small: 'card-small',
            normal: 'card-normal',
            large: 'card-large'
        };

        const cardEl = document.createElement('div');
        cardEl.className = `card rarity-${card.rarity.toLowerCase()} ${sizeClasses[opts.size]} ${opts.selected ? 'selected' : ''}`;
        cardEl.dataset.cardId = card.id;

        // Generate stars HTML
        const maxStars = card.maxStars || 5;
        let starsHtml = '';
        for (let i = 0; i < maxStars; i++) {
            if (i < card.stars) {
                starsHtml += '<span class="card-star filled">★</span>';
            } else {
                starsHtml += '<span class="card-star empty">☆</span>';
            }
        }

        cardEl.innerHTML = `
            <div class="card-image">
                ${opts.showLevel ? `<span class="card-level">Lv.${card.level}</span>` : ''}
                ${opts.showElement ? `<span class="card-element">${elementData.emoji}</span>` : ''}
                <span class="card-portrait">${card.portrait}</span>
                <div class="card-stars">${starsHtml}</div>
                <span class="card-realm">${card.realm}</span>
            </div>
            <div class="card-info">
                <div class="card-name" style="color: ${rarityData.color}">${card.name}</div>
                ${opts.showStats ? `
                    <div class="card-stats">
                        <span class="card-stat atk">⚔️${Utils.formatNumberShort(card.attack)}</span>
                        <span class="card-stat def">🛡️${Utils.formatNumberShort(card.defense)}</span>
                    </div>
                ` : ''}
            </div>
            ${card.locked ? '<span class="card-lock">🔒</span>' : ''}
            ${card.favorite ? '<span class="card-favorite">❤️</span>' : ''}
        `;

        if (opts.onClick) {
            cardEl.addEventListener('click', () => opts.onClick(card));
        }

        if (opts.selectable) {
            cardEl.style.cursor = 'pointer';
        }

        return cardEl;
    }

    /**
     * Create a mini card element (for decks, team displays)
     */
    function createMiniCardElement(card, options = {}) {
        const defaults = {
            showLevel: true,
            onClick: null
        };
        const opts = { ...defaults, ...options };

        const rarityData = RARITIES[card.rarity];
        const elementData = ELEMENTS[card.element];

        const miniEl = document.createElement('div');
        miniEl.className = `mini-card rarity-${card.rarity.toLowerCase()}`;
        miniEl.dataset.cardId = card.id;

        // Generate stars HTML
        let starsHtml = '';
        for (let i = 0; i < card.stars; i++) {
            starsHtml += '★';
        }

        miniEl.innerHTML = `
            <div class="mini-card-portrait">
                <span class="mini-card-realm">${card.realm}</span>
                <span class="mini-card-element">${elementData.emoji}</span>
                <span class="portrait-icon">${card.portrait}</span>
            </div>
            <div class="mini-card-info">
                <div class="mini-card-stars" style="color: #ffd700">${starsHtml}</div>
                <div class="mini-card-name" style="color: ${rarityData.color}">${card.name}</div>
                ${opts.showLevel ? `<div class="mini-card-level">Lv.${card.level}</div>` : ''}
            </div>
        `;

        if (opts.onClick) {
            miniEl.addEventListener('click', () => opts.onClick(card));
            miniEl.style.cursor = 'pointer';
        }

        return miniEl;
    }

    /**
     * Create card detail view
     */
    function createCardDetailElement(card) {
        const rarityData = RARITIES[card.rarity];
        const elementData = ELEMENTS[card.element];
        const typeData = CARD_TYPES[card.type];

        // Generate stars
        let starsHtml = '';
        for (let i = 0; i < card.maxStars; i++) {
            starsHtml += i < card.stars ? '★' : '☆';
        }

        const expPercent = (card.exp / card.expToNext) * 100;

        const detailEl = document.createElement('div');
        detailEl.className = 'card-detail';
        detailEl.innerHTML = `
            <div class="card-detail-header">
                <div class="card-detail-portrait" style="border-color: ${rarityData.color}">
                    <span class="card-detail-icon">${card.portrait}</span>
                </div>
                <div class="card-detail-title">
                    <h2 style="color: ${rarityData.color}">${card.name}</h2>
                    <div class="card-detail-stars">${starsHtml}</div>
                    <div class="card-detail-badges">
                        <span class="badge" style="background: ${rarityData.color}">${card.rarity}</span>
                        <span class="badge" style="background: ${elementData.color}">${elementData.emoji} ${elementData.name}</span>
                        <span class="badge badge-primary">${typeData.emoji} ${typeData.name}</span>
                        <span class="badge badge-primary">Realm ${card.realm}</span>
                    </div>
                </div>
            </div>
            
            <div class="card-detail-level">
                <div class="level-info">
                    <span>Level ${card.level} / ${getMaxLevel(card.rarity)}</span>
                    <span>${card.exp} / ${card.expToNext} EXP</span>
                </div>
                <div class="progress-bar">
                    <div class="progress-bar-fill purple" style="width: ${expPercent}%"></div>
                </div>
            </div>
            
            <div class="card-detail-stats">
                <div class="stat-item">
                    <span class="stat-icon">⚔️</span>
                    <span class="stat-label">Attack</span>
                    <span class="stat-value" style="color: #e74c3c">${Utils.formatNumber(card.attack)}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-icon">🛡️</span>
                    <span class="stat-label">Defense</span>
                    <span class="stat-value" style="color: #3498db">${Utils.formatNumber(card.defense)}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-icon">❤️</span>
                    <span class="stat-label">HP</span>
                    <span class="stat-value" style="color: #2ecc71">${Utils.formatNumber(card.hp)}</span>
                </div>
            </div>
            
            ${card.passive ? `
                <div class="card-detail-skill passive">
                    <div class="skill-header">
                        <span class="skill-type">Passive</span>
                        <span class="skill-name">${card.passive.name}</span>
                    </div>
                    <p class="skill-desc">${card.passive.description}</p>
                </div>
            ` : ''}
            
            ${card.skill ? `
                <div class="card-detail-skill active">
                    <div class="skill-header">
                        <span class="skill-type">Active</span>
                        <span class="skill-name">${card.skill.name}</span>
                        <span class="skill-cooldown">CD: ${card.skill.cooldown}</span>
                    </div>
                    <p class="skill-desc">${card.skill.description}</p>
                </div>
            ` : ''}
            
            <p class="card-detail-desc">${card.description}</p>
        `;

        return detailEl;
    }

    /**
     * Show card detail modal
     */
    function showCardDetail(card, options = {}) {
        const detailEl = createCardDetailElement(card);
        
        const actionsHtml = options.showActions !== false ? `
            <div class="card-detail-actions">
                <button class="btn btn-secondary" data-action="lock">
                    ${card.locked ? '🔓 Unlock' : '🔒 Lock'}
                </button>
                <button class="btn btn-secondary" data-action="favorite">
                    ${card.favorite ? '💔 Unfavorite' : '❤️ Favorite'}
                </button>
                ${options.onEnhance ? '<button class="btn btn-primary" data-action="enhance">⬆️ Enhance</button>' : ''}
                ${options.onEvolve ? '<button class="btn btn-gold" data-action="evolve">🔄 Evolve</button>' : ''}
            </div>
        ` : '';

        const modal = UI.showModal(detailEl.outerHTML + actionsHtml);

        // Setup action handlers
        modal.querySelector('[data-action="lock"]')?.addEventListener('click', () => {
            card.locked = !card.locked;
            updateCard(card);
            UI.hideModal(modal);
            UI.showToast(card.locked ? 'Card locked!' : 'Card unlocked!', 'info');
        });

        modal.querySelector('[data-action="favorite"]')?.addEventListener('click', () => {
            card.favorite = !card.favorite;
            updateCard(card);
            UI.hideModal(modal);
            UI.showToast(card.favorite ? 'Added to favorites!' : 'Removed from favorites!', 'info');
        });

        if (options.onEnhance) {
            modal.querySelector('[data-action="enhance"]')?.addEventListener('click', () => {
                UI.hideModal(modal);
                options.onEnhance(card);
            });
        }

        if (options.onEvolve) {
            modal.querySelector('[data-action="evolve"]')?.addEventListener('click', () => {
                UI.hideModal(modal);
                options.onEvolve(card);
            });
        }

        return modal;
    }

    /**
     * Initialize module
     */
    function init() {
        // Add card detail styles
        addCardDetailStyles();
        console.log('[Cards] Module ready with', Object.keys(CardDatabase).length, 'card templates');
    }

    /**
     * Add styles for card detail view
     */
    function addCardDetailStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .card-detail { padding: 10px 0; }
            .card-detail-header { display: flex; gap: 16px; margin-bottom: 16px; }
            .card-detail-portrait {
                width: 80px; height: 80px;
                border-radius: 12px;
                background: linear-gradient(180deg, #3d2b5e 0%, #2d1b4e 100%);
                border: 3px solid;
                display: flex; align-items: center; justify-content: center;
                font-size: 48px;
                flex-shrink: 0;
            }
            .card-detail-title { flex: 1; }
            .card-detail-title h2 { font-size: 18px; margin-bottom: 4px; }
            .card-detail-stars { color: #ffd700; font-size: 16px; margin-bottom: 8px; }
            .card-detail-badges { display: flex; flex-wrap: wrap; gap: 6px; }
            .card-detail-level { margin-bottom: 16px; }
            .card-detail-level .level-info {
                display: flex; justify-content: space-between;
                font-size: 12px; color: #a0a0a0; margin-bottom: 4px;
            }
            .card-detail-stats {
                display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px;
                margin-bottom: 16px;
            }
            .card-detail-stats .stat-item {
                background: rgba(0,0,0,0.3);
                padding: 10px; border-radius: 8px; text-align: center;
            }
            .stat-item .stat-icon { font-size: 20px; display: block; margin-bottom: 4px; }
            .stat-item .stat-label { font-size: 10px; color: #808080; display: block; }
            .stat-item .stat-value { font-size: 16px; font-weight: bold; }
            .card-detail-skill {
                background: rgba(0,0,0,0.3);
                padding: 12px; border-radius: 8px; margin-bottom: 10px;
            }
            .card-detail-skill.passive { border-left: 3px solid #3498db; }
            .card-detail-skill.active { border-left: 3px solid #e74c3c; }
            .skill-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
            .skill-type {
                font-size: 10px; padding: 2px 6px; border-radius: 4px;
                background: rgba(255,255,255,0.1); color: #a0a0a0;
            }
            .skill-name { font-size: 14px; font-weight: bold; color: #ffd700; flex: 1; }
            .skill-cooldown { font-size: 11px; color: #e74c3c; }
            .skill-desc { font-size: 12px; color: #c0c0c0; line-height: 1.4; }
            .card-detail-desc {
                font-size: 11px; color: #808080; font-style: italic;
                text-align: center; margin-top: 12px;
            }
            .card-detail-actions {
                display: flex; gap: 8px; margin-top: 16px; flex-wrap: wrap;
            }
            .card-detail-actions .btn { flex: 1; min-width: 100px; }

            /* Mini card styles */
            .mini-card {
                width: 70px; height: 100px;
                border-radius: 8px; overflow: hidden;
                border: 2px solid; position: relative;
                background: linear-gradient(180deg, #3d2b5e 0%, #1a0a2e 100%);
            }
            .mini-card.rarity-n { border-color: #808080; }
            .mini-card.rarity-r { border-color: #2ecc71; }
            .mini-card.rarity-sr { border-color: #3498db; }
            .mini-card.rarity-ssr { border-color: #9b59b6; }
            .mini-card.rarity-ur { border-color: #f39c12; animation: urGlow 2s ease-in-out infinite; }
            .mini-card-portrait {
                height: 60px; display: flex; align-items: center; justify-content: center;
                font-size: 32px; position: relative;
            }
            .mini-card-realm {
                position: absolute; top: 2px; right: 2px;
                font-size: 8px; font-weight: bold;
                background: rgba(107, 63, 160, 0.9);
                padding: 1px 4px; border-radius: 3px; color: #ffd700;
            }
            .mini-card-element {
                position: absolute; bottom: 2px; left: 2px;
                font-size: 12px;
            }
            .mini-card-info {
                padding: 4px; text-align: center;
                background: linear-gradient(180deg, #1a0a2e 0%, #0f0f23 100%);
            }
            .mini-card-stars { font-size: 7px; }
            .mini-card-name {
                font-size: 8px; font-weight: bold;
                white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
            }
            .mini-card-level {
                font-size: 9px; font-weight: bold; color: #ffd700;
                background: rgba(0,0,0,0.4); border-radius: 8px;
                padding: 1px 4px; display: inline-block; margin-top: 2px;
            }

            /* Card grid adjustments for new card styles */
            .card-normal { width: 100px; height: 150px; }
            .card-small { width: 70px; height: 105px; }
            .card-large { width: 140px; height: 210px; }
            .card-stars {
                position: absolute; bottom: 4px; left: 50%;
                transform: translateX(-50%);
                display: flex; gap: 1px;
            }
            .card-star { font-size: 10px; }
            .card-star.filled { color: #ffd700; }
            .card-star.empty { color: #404040; }
            .card-realm {
                position: absolute; top: 4px; right: 4px;
                font-size: 9px; font-weight: bold;
                background: rgba(107, 63, 160, 0.9);
                padding: 2px 5px; border-radius: 4px; color: #ffd700;
            }
            .card-portrait { font-size: 36px; z-index: 1; }
            .card-lock, .card-favorite {
                position: absolute; font-size: 14px;
            }
            .card-lock { bottom: 4px; left: 4px; }
            .card-favorite { bottom: 4px; right: 4px; }
        `;
        document.head.appendChild(style);
    }

    // Public API
    return {
        init,
        
        // Constants
        RARITIES,
        ELEMENTS,
        REALMS,
        CARD_TYPES,
        
        // Database
        CardDatabase,
        getCardTemplate,
        getAllTemplates,
        getTemplatesByRarity,
        
        // Card creation & management
        createCard,
        recalculateStats,
        addExp,
        getMaxLevel,
        calculateExpToNext,
        
        // Collection management
        getCardById,
        addCardToCollection,
        removeCardFromCollection,
        updateCard,
        getAllCards,
        getCardsByRarity,
        getCardsByElement,
        
        // Rendering
        createCardElement,
        createMiniCardElement,
        createCardDetailElement,
        showCardDetail
    };
})();
