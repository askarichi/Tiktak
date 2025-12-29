/**
 * Deck Module
 * Handles deck building, synergies, and power calculations
 */
const Deck = (function() {
    
    // Deck configuration
    const CONFIG = {
        maxCards: 5,
        deckTypes: ['attack', 'defense']
    };

    // Synergy definitions
    const SYNERGIES = {
        element: {
            fire: { name: 'Inferno', minCards: 3, bonus: { attack: 0.15 }, description: '+15% ATK' },
            water: { name: 'Tidal', minCards: 3, bonus: { defense: 0.15 }, description: '+15% DEF' },
            earth: { name: 'Fortress', minCards: 3, bonus: { hp: 0.20 }, description: '+20% HP' },
            wind: { name: 'Tempest', minCards: 3, bonus: { speed: 0.20 }, description: '+20% Speed' },
            light: { name: 'Radiance', minCards: 3, bonus: { attack: 0.10, defense: 0.10 }, description: '+10% ATK/DEF' },
            dark: { name: 'Shadow', minCards: 3, bonus: { critRate: 0.15 }, description: '+15% Crit' }
        },
        type: {
            warrior: { name: 'Vanguard', minCards: 2, bonus: { attack: 0.10 }, description: '+10% ATK' },
            mage: { name: 'Arcane', minCards: 2, bonus: { skillDamage: 0.15 }, description: '+15% Skill DMG' },
            tank: { name: 'Bulwark', minCards: 2, bonus: { defense: 0.15 }, description: '+15% DEF' },
            healer: { name: 'Restoration', minCards: 2, bonus: { healing: 0.20 }, description: '+20% Healing' },
            assassin: { name: 'Lethal', minCards: 2, bonus: { critDamage: 0.25 }, description: '+25% Crit DMG' },
            support: { name: 'Unity', minCards: 2, bonus: { teamBuff: 0.10 }, description: '+10% Team Buff' }
        },
        realm: {
            same: { name: 'Realm Unity', minCards: 3, bonus: { allStats: 0.10 }, description: '+10% All Stats' },
            ascending: { name: 'Realm Ascension', minCards: 5, bonus: { allStats: 0.20 }, description: '+20% All Stats (All same realm)' }
        },
        rarity: {
            legendary: { name: 'Legendary Force', minCards: 3, rarities: ['SSR', 'UR'], bonus: { attack: 0.20, defense: 0.20 }, description: '+20% ATK/DEF (3+ SSR/UR)' }
        }
    };

    // Current state
    let currentDeckType = 'attack';
    let selectedCardId = null;

    /**
     * Initialize deck module
     */
    function init() {
        console.log('[Deck] Module ready');
    }

    /**
     * Show the deck builder screen
     */
    function show(deckType = 'attack') {
        currentDeckType = deckType;
        renderDeckBuilder();
    }

    /**
     * Render the complete deck builder
     */
    function renderDeckBuilder() {
        const content = `
            <div class="deck-builder">
                <div class="deck-builder-header">
                    <h2>📚 Deck Builder</h2>
                    <button class="modal-close-btn" id="deck-close-btn">✕</button>
                </div>
                
                <div class="deck-tabs">
                    <button class="deck-tab ${currentDeckType === 'attack' ? 'active' : ''}" data-deck="attack">
                        ⚔️ Attack Deck
                    </button>
                    <button class="deck-tab ${currentDeckType === 'defense' ? 'active' : ''}" data-deck="defense">
                        🛡️ Defense Deck
                    </button>
                </div>
                
                <div class="deck-slots-section">
                    <div class="deck-slots-header">
                        <span class="deck-slots-title">Current Deck</span>
                        <span class="deck-slots-count" id="deck-slots-count">0/5</span>
                    </div>
                    <div class="deck-slots-container" id="deck-slots-container">
                        <!-- Slots rendered here -->
                    </div>
                </div>
                
                <div class="deck-power-section" id="deck-power-section">
                    <!-- Power stats rendered here -->
                </div>
                
                <div class="deck-synergies-section" id="deck-synergies-section">
                    <!-- Synergies rendered here -->
                </div>
                
                <div class="deck-actions">
                    <button class="btn btn-secondary" id="btn-clear-deck">🗑️ Clear</button>
                    <button class="btn btn-primary" id="btn-auto-fill">⚡ Auto-Fill Best</button>
                </div>
                
                <div class="deck-cards-section">
                    <div class="deck-cards-header">
                        <span>Available Cards</span>
                        <div class="deck-filter-buttons" id="deck-filter-buttons">
                            <button class="filter-btn active" data-filter="all">All</button>
                            <button class="filter-btn" data-filter="N">N</button>
                            <button class="filter-btn" data-filter="R">R</button>
                            <button class="filter-btn" data-filter="SR">SR</button>
                            <button class="filter-btn" data-filter="SSR">SSR</button>
                            <button class="filter-btn" data-filter="UR">UR</button>
                        </div>
                    </div>
                    <div class="deck-cards-grid" id="deck-cards-grid">
                        <!-- Available cards rendered here -->
                    </div>
                </div>
            </div>
        `;

        const modal = UI.showModal(content, { 
            showClose: false, 
            closeOnOverlay: false,
            className: 'deck-builder-modal'
        });

        // Add styles
        addDeckBuilderStyles();

        // Setup event listeners
        setupDeckBuilderEvents(modal);

        // Render initial state
        renderDeckSlots();
        renderDeckPower();
        renderSynergies();
        renderAvailableCards('all');
    }

    /**
     * Setup deck builder event listeners
     */
    function setupDeckBuilderEvents(modal) {
        // Close button
        modal.querySelector('#deck-close-btn')?.addEventListener('click', () => {
            UI.hideModal(modal);
            UI.renderActiveTeam();
            UI.recalculateBattlePower();
        });

        // Deck type tabs
        modal.querySelectorAll('.deck-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                currentDeckType = tab.dataset.deck;
                modal.querySelectorAll('.deck-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                renderDeckSlots();
                renderDeckPower();
                renderSynergies();
                renderAvailableCards('all');
            });
        });

        // Clear deck
        modal.querySelector('#btn-clear-deck')?.addEventListener('click', () => {
            clearDeck(currentDeckType);
            Utils.vibrate(30);
        });

        // Auto-fill
        modal.querySelector('#btn-auto-fill')?.addEventListener('click', () => {
            autoFillDeck(currentDeckType);
            Utils.vibrate([30, 20, 30]);
        });

        // Filter buttons
        modal.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                modal.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                renderAvailableCards(btn.dataset.filter);
            });
        });
    }

    /**
     * Render deck slots
     */
    function renderDeckSlots() {
        const container = document.getElementById('deck-slots-container');
        const countEl = document.getElementById('deck-slots-count');
        if (!container) return;

        const deckCards = getDeckCards(currentDeckType);
        const allCards = Cards.getAllCards();

        container.innerHTML = '';

        for (let i = 0; i < CONFIG.maxCards; i++) {
            const cardId = deckCards[i];
            const card = cardId ? allCards.find(c => c.id === cardId) : null;

            const slot = document.createElement('div');
            slot.className = `deck-slot ${card ? 'filled' : 'empty'}`;
            slot.dataset.slotIndex = i;

            if (card) {
                const rarityColors = {
                    'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db', 
                    'SSR': '#9b59b6', 'UR': '#f39c12'
                };
                slot.style.borderColor = rarityColors[card.rarity];
                
                // Stars
                let starsHtml = '';
                for (let s = 0; s < (card.stars || 1); s++) {
                    starsHtml += '★';
                }

                slot.innerHTML = `
                    <div class="deck-slot-portrait">${card.portrait || '🦸'}</div>
                    <div class="deck-slot-stars">${starsHtml}</div>
                    <div class="deck-slot-level">Lv.${card.level || 1}</div>
                    <div class="deck-slot-rarity" style="color: ${rarityColors[card.rarity]}">${card.rarity}</div>
                    <button class="deck-slot-remove" data-card-id="${card.id}">✕</button>
                `;

                // Remove button
                slot.querySelector('.deck-slot-remove').addEventListener('click', (e) => {
                    e.stopPropagation();
                    removeFromDeck(currentDeckType, card.id);
                    Utils.vibrate(20);
                });
            } else {
                slot.innerHTML = `
                    <div class="deck-slot-empty">+</div>
                `;
            }

            container.appendChild(slot);
        }

        if (countEl) {
            countEl.textContent = `${deckCards.length}/${CONFIG.maxCards}`;
        }
    }

    /**
     * Render deck power stats
     */
    function renderDeckPower() {
        const container = document.getElementById('deck-power-section');
        if (!container) return;

        const power = calculateDeckPower(currentDeckType);
        const synergies = calculateSynergies(currentDeckType);

        // Apply synergy bonuses to display
        let displayAtk = power.attack;
        let displayDef = power.defense;
        let displayHp = power.hp;

        synergies.forEach(syn => {
            if (syn.bonus.attack) displayAtk = Math.floor(displayAtk * (1 + syn.bonus.attack));
            if (syn.bonus.defense) displayDef = Math.floor(displayDef * (1 + syn.bonus.defense));
            if (syn.bonus.hp) displayHp = Math.floor(displayHp * (1 + syn.bonus.hp));
            if (syn.bonus.allStats) {
                displayAtk = Math.floor(displayAtk * (1 + syn.bonus.allStats));
                displayDef = Math.floor(displayDef * (1 + syn.bonus.allStats));
                displayHp = Math.floor(displayHp * (1 + syn.bonus.allStats));
            }
        });

        container.innerHTML = `
            <div class="deck-power-title">Deck Power</div>
            <div class="deck-power-stats">
                <div class="deck-power-stat">
                    <span class="power-icon">⚔️</span>
                    <span class="power-label">ATK</span>
                    <span class="power-value atk">${Utils.formatNumber(displayAtk)}</span>
                    ${synergies.some(s => s.bonus.attack || s.bonus.allStats) ? '<span class="power-bonus">↑</span>' : ''}
                </div>
                <div class="deck-power-stat">
                    <span class="power-icon">🛡️</span>
                    <span class="power-label">DEF</span>
                    <span class="power-value def">${Utils.formatNumber(displayDef)}</span>
                    ${synergies.some(s => s.bonus.defense || s.bonus.allStats) ? '<span class="power-bonus">↑</span>' : ''}
                </div>
                <div class="deck-power-stat">
                    <span class="power-icon">❤️</span>
                    <span class="power-label">HP</span>
                    <span class="power-value hp">${Utils.formatNumber(displayHp)}</span>
                    ${synergies.some(s => s.bonus.hp || s.bonus.allStats) ? '<span class="power-bonus">↑</span>' : ''}
                </div>
            </div>
            <div class="deck-total-power">
                <span>Total Power:</span>
                <span class="total-power-value">${Utils.formatNumber(displayAtk + displayDef + Math.floor(displayHp / 10))}</span>
            </div>
        `;
    }

    /**
     * Render active synergies
     */
    function renderSynergies() {
        const container = document.getElementById('deck-synergies-section');
        if (!container) return;

        const synergies = calculateSynergies(currentDeckType);
        const potential = calculatePotentialSynergies(currentDeckType);

        if (synergies.length === 0 && potential.length === 0) {
            container.innerHTML = `
                <div class="deck-synergies-empty">
                    <span>Add more cards to unlock synergies!</span>
                </div>
            `;
            return;
        }

        let html = '<div class="deck-synergies-title">Synergies</div><div class="deck-synergies-list">';

        // Active synergies
        synergies.forEach(syn => {
            html += `
                <div class="synergy-item active">
                    <span class="synergy-icon">${syn.icon || '⚡'}</span>
                    <div class="synergy-info">
                        <span class="synergy-name">${syn.name}</span>
                        <span class="synergy-desc">${syn.description}</span>
                    </div>
                    <span class="synergy-status active">Active</span>
                </div>
            `;
        });

        // Potential synergies (close to activating)
        potential.forEach(pot => {
            html += `
                <div class="synergy-item potential">
                    <span class="synergy-icon">${pot.icon || '⚡'}</span>
                    <div class="synergy-info">
                        <span class="synergy-name">${pot.name}</span>
                        <span class="synergy-desc">${pot.description}</span>
                    </div>
                    <span class="synergy-status potential">${pot.current}/${pot.required}</span>
                </div>
            `;
        });

        html += '</div>';
        container.innerHTML = html;
    }

    /**
     * Render available cards grid
     */
    function renderAvailableCards(filter = 'all') {
        const container = document.getElementById('deck-cards-grid');
        if (!container) return;

        const allCards = Cards.getAllCards();
        const deckCards = getDeckCards(currentDeckType);

        // Filter cards
        let filteredCards = allCards;
        if (filter !== 'all') {
            filteredCards = allCards.filter(c => c.rarity === filter);
        }

        // Sort by power (attack + defense)
        filteredCards.sort((a, b) => {
            const powerA = (a.attack || 0) + (a.defense || 0);
            const powerB = (b.attack || 0) + (b.defense || 0);
            return powerB - powerA;
        });

        if (filteredCards.length === 0) {
            container.innerHTML = `
                <div class="deck-cards-empty">
                    <span class="empty-icon">📭</span>
                    <span>No cards available</span>
                    <span class="empty-hint">Summon cards to build your deck!</span>
                </div>
            `;
            return;
        }

        container.innerHTML = '';

        filteredCards.forEach(card => {
            const inDeck = deckCards.includes(card.id);
            const inOtherDeck = isCardInOtherDeck(currentDeckType, card.id);
            
            const cardEl = document.createElement('div');
            cardEl.className = `deck-card-item ${inDeck ? 'in-deck' : ''} ${inOtherDeck ? 'in-other-deck' : ''}`;
            cardEl.dataset.cardId = card.id;

            const rarityColors = {
                'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db', 
                'SSR': '#9b59b6', 'UR': '#f39c12'
            };

            const elementEmojis = {
                fire: '🔥', water: '💧', earth: '🌍',
                wind: '💨', light: '✨', dark: '🌙'
            };

            // Stars
            let starsHtml = '';
            for (let s = 0; s < (card.stars || 1); s++) {
                starsHtml += '★';
            }

            cardEl.innerHTML = `
                <div class="deck-card-border" style="border-color: ${rarityColors[card.rarity]}">
                    <div class="deck-card-portrait">
                        <span class="deck-card-element">${elementEmojis[card.element] || '⚪'}</span>
                        <span class="deck-card-realm">${card.realm || 'I'}</span>
                        <span class="deck-card-icon">${card.portrait || '🦸'}</span>
                    </div>
                    <div class="deck-card-info">
                        <div class="deck-card-stars">${starsHtml}</div>
                        <div class="deck-card-name" style="color: ${rarityColors[card.rarity]}">${card.name}</div>
                        <div class="deck-card-level">Lv.${card.level || 1}</div>
                        <div class="deck-card-stats">
                            <span class="stat-atk">⚔️${Utils.formatNumberShort(card.attack || 0)}</span>
                            <span class="stat-def">🛡️${Utils.formatNumberShort(card.defense || 0)}</span>
                        </div>
                    </div>
                    ${inDeck ? '<div class="deck-card-badge in-deck">In Deck</div>' : ''}
                    ${inOtherDeck ? '<div class="deck-card-badge other-deck">Other Deck</div>' : ''}
                </div>
            `;

            // Click to add/remove
            cardEl.addEventListener('click', () => {
                if (inDeck) {
                    removeFromDeck(currentDeckType, card.id);
                } else if (!inOtherDeck && deckCards.length < CONFIG.maxCards) {
                    addToDeck(currentDeckType, card.id);
                } else if (inOtherDeck) {
                    UI.showToast('Card is in other deck!', 'warning');
                } else {
                    UI.showToast('Deck is full!', 'warning');
                }
                Utils.vibrate(20);
            });

            container.appendChild(cardEl);
        });
    }

    /**
     * Get cards in a deck
     */
    function getDeckCards(deckType) {
        return GameState.get(`decks.${deckType}.cards`) || [];
    }

    /**
     * Check if card is in other deck
     */
    function isCardInOtherDeck(currentDeck, cardId) {
        const otherDeck = currentDeck === 'attack' ? 'defense' : 'attack';
        const otherCards = getDeckCards(otherDeck);
        return otherCards.includes(cardId);
    }

    /**
     * Add card to deck
     */
    function addToDeck(deckType, cardId) {
        const deckCards = getDeckCards(deckType);
        
        if (deckCards.length >= CONFIG.maxCards) {
            UI.showToast('Deck is full!', 'warning');
            return false;
        }

        if (deckCards.includes(cardId)) {
            UI.showToast('Card already in deck!', 'warning');
            return false;
        }

        deckCards.push(cardId);
        GameState.set(`decks.${deckType}.cards`, deckCards);

        renderDeckSlots();
        renderDeckPower();
        renderSynergies();
        renderAvailableCards(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');

        UI.showToast('Card added!', 'success');
        return true;
    }

    /**
     * Remove card from deck
     */
    function removeFromDeck(deckType, cardId) {
        const deckCards = getDeckCards(deckType);
        const index = deckCards.indexOf(cardId);

        if (index > -1) {
            deckCards.splice(index, 1);
            GameState.set(`decks.${deckType}.cards`, deckCards);

            renderDeckSlots();
            renderDeckPower();
            renderSynergies();
            renderAvailableCards(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');

            UI.showToast('Card removed!', 'info');
            return true;
        }
        return false;
    }

    /**
     * Clear entire deck
     */
    function clearDeck(deckType) {
        GameState.set(`decks.${deckType}.cards`, []);
        
        renderDeckSlots();
        renderDeckPower();
        renderSynergies();
        renderAvailableCards(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');

        UI.showToast('Deck cleared!', 'info');
    }

    /**
     * Auto-fill deck with best cards
     */
    function autoFillDeck(deckType) {
        const allCards = Cards.getAllCards();
        const currentDeck = getDeckCards(deckType);
        const otherDeck = getDeckCards(deckType === 'attack' ? 'defense' : 'attack');

        // Get available cards (not in either deck)
        let available = allCards.filter(c => 
            !currentDeck.includes(c.id) && !otherDeck.includes(c.id)
        );

        if (available.length === 0 && currentDeck.length < CONFIG.maxCards) {
            UI.showToast('No available cards!', 'warning');
            return;
        }

        // Sort by power
        available.sort((a, b) => {
            const scoreA = calculateCardScore(a, deckType);
            const scoreB = calculateCardScore(b, deckType);
            return scoreB - scoreA;
        });

        // Fill empty slots
        const slotsToFill = CONFIG.maxCards - currentDeck.length;
        const cardsToAdd = available.slice(0, slotsToFill);

        cardsToAdd.forEach(card => {
            currentDeck.push(card.id);
        });

        GameState.set(`decks.${deckType}.cards`, currentDeck);

        renderDeckSlots();
        renderDeckPower();
        renderSynergies();
        renderAvailableCards(document.querySelector('.filter-btn.active')?.dataset.filter || 'all');

        UI.showToast(`Added ${cardsToAdd.length} cards!`, 'success');
    }

    /**
     * Calculate card score for auto-fill
     */
    function calculateCardScore(card, deckType) {
        let score = 0;

        // Base stats
        score += card.attack || 0;
        score += card.defense || 0;
        score += (card.hp || 0) / 10;

        // Rarity bonus
        const rarityScore = { 'N': 1, 'R': 2, 'SR': 3, 'SSR': 5, 'UR': 8 };
        score *= rarityScore[card.rarity] || 1;

        // Star bonus
        score *= 1 + ((card.stars || 1) - 1) * 0.2;

        // Type preference for deck type
        if (deckType === 'attack') {
            if (card.type === 'warrior' || card.type === 'mage' || card.type === 'assassin') {
                score *= 1.2;
            }
        } else {
            if (card.type === 'tank' || card.type === 'healer' || card.type === 'support') {
                score *= 1.2;
            }
        }

        return score;
    }

    /**
     * Calculate deck power (raw stats)
     */
    function calculateDeckPower(deckType) {
        const deckCards = getDeckCards(deckType);
        const allCards = Cards.getAllCards();

        let totalAtk = 0;
        let totalDef = 0;
        let totalHp = 0;

        deckCards.forEach(cardId => {
            const card = allCards.find(c => c.id === cardId);
            if (card) {
                totalAtk += card.attack || 0;
                totalDef += card.defense || 0;
                totalHp += card.hp || 0;
            }
        });

        return {
            attack: totalAtk,
            defense: totalDef,
            hp: totalHp
        };
    }

    /**
     * Calculate active synergies
     */
    function calculateSynergies(deckType) {
        const deckCards = getDeckCards(deckType);
        const allCards = Cards.getAllCards();
        const activeSynergies = [];

        if (deckCards.length === 0) return activeSynergies;

        // Get card properties
        const cards = deckCards.map(id => allCards.find(c => c.id === id)).filter(Boolean);

        // Element synergies
        const elementCounts = {};
        cards.forEach(card => {
            elementCounts[card.element] = (elementCounts[card.element] || 0) + 1;
        });

        Object.entries(elementCounts).forEach(([element, count]) => {
            const synergy = SYNERGIES.element[element];
            if (synergy && count >= synergy.minCards) {
                activeSynergies.push({
                    type: 'element',
                    key: element,
                    name: synergy.name,
                    description: synergy.description,
                    bonus: synergy.bonus,
                    icon: Cards.ELEMENTS[element]?.emoji || '⚡'
                });
            }
        });

        // Type synergies
        const typeCounts = {};
        cards.forEach(card => {
            typeCounts[card.type] = (typeCounts[card.type] || 0) + 1;
        });

        Object.entries(typeCounts).forEach(([type, count]) => {
            const synergy = SYNERGIES.type[type];
            if (synergy && count >= synergy.minCards) {
                activeSynergies.push({
                    type: 'type',
                    key: type,
                    name: synergy.name,
                    description: synergy.description,
                    bonus: synergy.bonus,
                    icon: Cards.CARD_TYPES[type]?.emoji || '⚔️'
                });
            }
        });

        // Realm synergies
        const realmCounts = {};
        cards.forEach(card => {
            realmCounts[card.realm] = (realmCounts[card.realm] || 0) + 1;
        });

        Object.entries(realmCounts).forEach(([realm, count]) => {
            if (count >= 3) {
                activeSynergies.push({
                    type: 'realm',
                    key: realm,
                    name: SYNERGIES.realm.same.name,
                    description: SYNERGIES.realm.same.description,
                    bonus: SYNERGIES.realm.same.bonus,
                    icon: '🏰'
                });
            }
            if (count >= 5) {
                activeSynergies.push({
                    type: 'realm',
                    key: realm,
                    name: SYNERGIES.realm.ascending.name,
                    description: SYNERGIES.realm.ascending.description,
                    bonus: SYNERGIES.realm.ascending.bonus,
                    icon: '👑'
                });
            }
        });

        // Rarity synergy (3+ SSR/UR)
        const highRarityCount = cards.filter(c => c.rarity === 'SSR' || c.rarity === 'UR').length;
        if (highRarityCount >= 3) {
            activeSynergies.push({
                type: 'rarity',
                key: 'legendary',
                name: SYNERGIES.rarity.legendary.name,
                description: SYNERGIES.rarity.legendary.description,
                bonus: SYNERGIES.rarity.legendary.bonus,
                icon: '⭐'
            });
        }

        return activeSynergies;
    }

    /**
     * Calculate potential synergies (close to activating)
     */
    function calculatePotentialSynergies(deckType) {
        const deckCards = getDeckCards(deckType);
        const allCards = Cards.getAllCards();
        const potentialSynergies = [];
        const activeSynergies = calculateSynergies(deckType);

        if (deckCards.length === 0 || deckCards.length >= CONFIG.maxCards) return potentialSynergies;

        const cards = deckCards.map(id => allCards.find(c => c.id === id)).filter(Boolean);

        // Element synergies (need 1 more)
        const elementCounts = {};
        cards.forEach(card => {
            elementCounts[card.element] = (elementCounts[card.element] || 0) + 1;
        });

        Object.entries(elementCounts).forEach(([element, count]) => {
            const synergy = SYNERGIES.element[element];
            if (synergy && count === synergy.minCards - 1) {
                // Check if not already active
                if (!activeSynergies.some(s => s.type === 'element' && s.key === element)) {
                    potentialSynergies.push({
                        type: 'element',
                        key: element,
                        name: synergy.name,
                        description: synergy.description,
                        icon: Cards.ELEMENTS[element]?.emoji || '⚡',
                        current: count,
                        required: synergy.minCards
                    });
                }
            }
        });

        // Type synergies (need 1 more)
        const typeCounts = {};
        cards.forEach(card => {
            typeCounts[card.type] = (typeCounts[card.type] || 0) + 1;
        });

        Object.entries(typeCounts).forEach(([type, count]) => {
            const synergy = SYNERGIES.type[type];
            if (synergy && count === synergy.minCards - 1) {
                if (!activeSynergies.some(s => s.type === 'type' && s.key === type)) {
                    potentialSynergies.push({
                        type: 'type',
                        key: type,
                        name: synergy.name,
                        description: synergy.description,
                        icon: Cards.CARD_TYPES[type]?.emoji || '⚔️',
                        current: count,
                        required: synergy.minCards
                    });
                }
            }
        });

        return potentialSynergies;
    }

    /**
     * Get deck with synergy bonuses applied
     */
    function getDeckWithBonuses(deckType) {
        const basePower = calculateDeckPower(deckType);
        const synergies = calculateSynergies(deckType);

        let finalPower = { ...basePower };

        synergies.forEach(syn => {
            if (syn.bonus.attack) {
                finalPower.attack = Math.floor(finalPower.attack * (1 + syn.bonus.attack));
            }
            if (syn.bonus.defense) {
                finalPower.defense = Math.floor(finalPower.defense * (1 + syn.bonus.defense));
            }
            if (syn.bonus.hp) {
                finalPower.hp = Math.floor(finalPower.hp * (1 + syn.bonus.hp));
            }
            if (syn.bonus.allStats) {
                finalPower.attack = Math.floor(finalPower.attack * (1 + syn.bonus.allStats));
                finalPower.defense = Math.floor(finalPower.defense * (1 + syn.bonus.allStats));
                finalPower.hp = Math.floor(finalPower.hp * (1 + syn.bonus.allStats));
            }
        });

        return {
            power: finalPower,
            synergies: synergies
        };
    }

    /**
     * Add deck builder styles
     */
    function addDeckBuilderStyles() {
        if (document.getElementById('deck-builder-styles')) return;

        const style = document.createElement('style');
        style.id = 'deck-builder-styles';
        style.textContent = `
            .deck-builder-modal .modal-container {
                width: 95%;
                max-width: 420px;
                max-height: 90vh;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }
            .deck-builder-modal .modal-content {
                padding: 0;
                overflow: hidden;
                display: flex;
                flex-direction: column;
                height: 100%;
            }
            .deck-builder {
                display: flex;
                flex-direction: column;
                height: 100%;
                overflow: hidden;
            }
            .deck-builder-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px 16px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border-bottom: 2px solid #6b3fa0;
            }
            .deck-builder-header h2 {
                color: #ffd700;
                font-size: 18px;
            }
            .modal-close-btn {
                width: 32px;
                height: 32px;
                background: rgba(255,255,255,0.1);
                border: none;
                border-radius: 50%;
                color: #fff;
                font-size: 16px;
                cursor: pointer;
            }
            .deck-tabs {
                display: flex;
                background: rgba(0,0,0,0.3);
                padding: 8px;
                gap: 8px;
            }
            .deck-tab {
                flex: 1;
                padding: 10px;
                background: transparent;
                border: 2px solid #5d3b8e;
                border-radius: 8px;
                color: #808080;
                font-size: 13px;
                font-weight: bold;
                cursor: pointer;
                transition: all 0.2s ease;
            }
            .deck-tab.active {
                background: linear-gradient(180deg, #6b3fa0 0%, #4a2870 100%);
                border-color: #8b5fc0;
                color: #fff;
            }
            .deck-slots-section {
                padding: 12px;
                background: rgba(0,0,0,0.2);
                border-bottom: 1px solid rgba(107, 63, 160, 0.3);
            }
            .deck-slots-header {
                display: flex;
                justify-content: space-between;
                margin-bottom: 10px;
            }
            .deck-slots-title {
                font-size: 13px;
                font-weight: bold;
                color: #ffd700;
            }
            .deck-slots-count {
                font-size: 13px;
                color: #4ade80;
            }
            .deck-slots-container {
                display: flex;
                justify-content: space-between;
                gap: 6px;
            }
            .deck-slot {
                width: 58px;
                height: 80px;
                border: 2px solid #5d3b8e;
                border-radius: 8px;
                background: rgba(45, 27, 78, 0.4);
                position: relative;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                overflow: hidden;
            }
            .deck-slot.empty {
                border-style: dashed;
            }
            .deck-slot.filled {
                border-style: solid;
            }
            .deck-slot-portrait {
                font-size: 28px;
                margin-top: 4px;
            }
            .deck-slot-stars {
                font-size: 7px;
                color: #ffd700;
                position: absolute;
                top: 2px;
                left: 50%;
                transform: translateX(-50%);
            }
            .deck-slot-level {
                font-size: 9px;
                font-weight: bold;
                color: #ffd700;
                background: rgba(0,0,0,0.5);
                padding: 1px 6px;
                border-radius: 8px;
                margin-top: 4px;
            }
            .deck-slot-rarity {
                font-size: 8px;
                font-weight: bold;
                position: absolute;
                top: 2px;
                right: 2px;
            }
            .deck-slot-remove {
                position: absolute;
                bottom: 2px;
                right: 2px;
                width: 16px;
                height: 16px;
                background: rgba(239, 68, 68, 0.8);
                border: none;
                border-radius: 50%;
                color: #fff;
                font-size: 10px;
                cursor: pointer;
            }
            .deck-slot-empty {
                font-size: 24px;
                color: #5d3b8e;
            }
            .deck-power-section {
                padding: 10px 12px;
                background: rgba(0,0,0,0.2);
                border-bottom: 1px solid rgba(107, 63, 160, 0.3);
            }
            .deck-power-title {
                font-size: 11px;
                color: #a0a0a0;
                margin-bottom: 6px;
            }
            .deck-power-stats {
                display: flex;
                justify-content: space-around;
            }
            .deck-power-stat {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 2px;
            }
            .power-icon {
                font-size: 16px;
            }
            .power-label {
                font-size: 10px;
                color: #808080;
            }
            .power-value {
                font-size: 14px;
                font-weight: bold;
            }
            .power-value.atk { color: #f87171; }
            .power-value.def { color: #60a5fa; }
            .power-value.hp { color: #4ade80; }
            .power-bonus {
                color: #4ade80;
                font-size: 12px;
                animation: pulse 1s infinite;
            }
            .deck-total-power {
                display: flex;
                justify-content: space-between;
                margin-top: 8px;
                padding-top: 8px;
                border-top: 1px solid rgba(255,255,255,0.1);
                font-size: 12px;
            }
            .total-power-value {
                font-weight: bold;
                color: #ffd700;
            }
            .deck-synergies-section {
                padding: 10px 12px;
                background: rgba(0,0,0,0.2);
                border-bottom: 1px solid rgba(107, 63, 160, 0.3);
                max-height: 100px;
                overflow-y: auto;
            }
            .deck-synergies-title {
                font-size: 11px;
                color: #a0a0a0;
                margin-bottom: 6px;
            }
            .deck-synergies-empty {
                text-align: center;
                padding: 8px;
                color: #606080;
                font-size: 11px;
            }
            .deck-synergies-list {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .synergy-item {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 6px 8px;
                background: rgba(0,0,0,0.3);
                border-radius: 6px;
                border: 1px solid;
            }
            .synergy-item.active {
                border-color: #22c55e;
            }
            .synergy-item.potential {
                border-color: #606080;
                opacity: 0.7;
            }
            .synergy-icon {
                font-size: 16px;
            }
            .synergy-info {
                flex: 1;
            }
            .synergy-name {
                font-size: 11px;
                font-weight: bold;
                color: #fff;
            }
            .synergy-desc {
                font-size: 9px;
                color: #a0a0a0;
            }
            .synergy-status {
                font-size: 10px;
                font-weight: bold;
                padding: 2px 6px;
                border-radius: 10px;
            }
            .synergy-status.active {
                background: #22c55e;
                color: #fff;
            }
            .synergy-status.potential {
                background: #606080;
                color: #fff;
            }
            .deck-actions {
                display: flex;
                gap: 8px;
                padding: 10px 12px;
                background: rgba(0,0,0,0.2);
                border-bottom: 1px solid rgba(107, 63, 160, 0.3);
            }
            .deck-actions .btn {
                flex: 1;
                padding: 10px;
                font-size: 12px;
            }
            .deck-cards-section {
                flex: 1;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }
            .deck-cards-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 10px 12px;
                background: rgba(0,0,0,0.2);
            }
            .deck-cards-header > span {
                font-size: 13px;
                font-weight: bold;
                color: #ffd700;
            }
            .deck-filter-buttons {
                display: flex;
                gap: 4px;
            }
            .filter-btn {
                padding: 4px 8px;
                background: transparent;
                border: 1px solid #5d3b8e;
                border-radius: 4px;
                color: #808080;
                font-size: 10px;
                font-weight: bold;
                cursor: pointer;
            }
            .filter-btn.active {
                background: #6b3fa0;
                border-color: #8b5fc0;
                color: #fff;
            }
            .deck-cards-grid {
                flex: 1;
                overflow-y: auto;
                padding: 10px;
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
                align-content: start;
            }
            .deck-cards-empty {
                grid-column: 1 / -1;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 40px 20px;
                color: #606080;
            }
            .empty-icon {
                font-size: 48px;
                margin-bottom: 12px;
            }
            .empty-hint {
                font-size: 11px;
                color: #404060;
                margin-top: 4px;
            }
            .deck-card-item {
                cursor: pointer;
                transition: transform 0.2s ease;
            }
            .deck-card-item:active {
                transform: scale(0.95);
            }
            .deck-card-item.in-deck {
                opacity: 0.5;
            }
            .deck-card-item.in-other-deck {
                opacity: 0.3;
            }
            .deck-card-border {
                border: 2px solid;
                border-radius: 8px;
                overflow: hidden;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                position: relative;
            }
            .deck-card-portrait {
                height: 55px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: linear-gradient(180deg, rgba(61, 43, 94, 0.8) 0%, rgba(45, 27, 78, 0.6) 100%);
                position: relative;
            }
            .deck-card-element {
                position: absolute;
                bottom: 2px;
                left: 2px;
                font-size: 12px;
            }
            .deck-card-realm {
                position: absolute;
                top: 2px;
                right: 2px;
                font-size: 8px;
                font-weight: bold;
                background: rgba(107, 63, 160, 0.9);
                padding: 1px 4px;
                border-radius: 3px;
                color: #ffd700;
            }
            .deck-card-icon {
                font-size: 28px;
            }
            .deck-card-info {
                padding: 4px;
                text-align: center;
            }
            .deck-card-stars {
                font-size: 8px;
                color: #ffd700;
            }
            .deck-card-name {
                font-size: 9px;
                font-weight: bold;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .deck-card-level {
                font-size: 9px;
                font-weight: bold;
                color: #ffd700;
            }
            .deck-card-stats {
                display: flex;
                justify-content: center;
                gap: 6px;
                font-size: 8px;
                margin-top: 2px;
            }
            .stat-atk { color: #f87171; }
            .stat-def { color: #60a5fa; }
            .deck-card-badge {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 9px;
                font-weight: bold;
                color: #fff;
            }
            .deck-card-badge.in-deck {
                background: rgba(34, 197, 94, 0.9);
            }
            .deck-card-badge.other-deck {
                background: rgba(239, 68, 68, 0.9);
            }
        `;
        document.head.appendChild(style);
    }

    // Public API
    return {
        init,
        show,
        renderDeckBuilder,
        getDeckCards,
        addToDeck,
        removeFromDeck,
        clearDeck,
        autoFillDeck,
        calculateDeckPower,
        calculateSynergies,
        getDeckWithBonuses,
        SYNERGIES,
        CONFIG
    };
})();
