/**
 * Evolve Module
 * Handles card evolution system - combines identical cards to increase stars
 */
const Evolve = (function() {
    
    // Evolution configuration
    const CONFIG = {
        maxStars: 5,
        goldCostBase: 1000,
        goldCostPerStar: 2000,
        goldCostPerRarity: {
            'N': 1,
            'R': 2,
            'SR': 4,
            'SSR': 8,
            'UR': 15
        },
        statBoostPerStar: 0.15, // 15% stat increase per star
        evolutionStages: [
            { stars: 1, name: 'Base', icon: '⭐', color: '#808080' },
            { stars: 2, name: 'Awakened', icon: '⭐⭐', color: '#2ecc71' },
            { stars: 3, name: 'Ascended', icon: '⭐⭐⭐', color: '#3498db' },
            { stars: 4, name: 'Exalted', icon: '⭐⭐⭐⭐', color: '#9b59b6' },
            { stars: 5, name: 'Transcendent', icon: '⭐⭐⭐⭐⭐', color: '#f39c12' }
        ]
    };

    // Current evolution state
    let selectedCard = null;
    let materialCard = null;
    let evolveModal = null;

    /**
     * Initialize evolve module
     */
    function init() {
        console.log('[Evolve] Module ready');
    }

    /**
     * Open evolve screen with optional pre-selected card
     */
    function openWithCard(cardId = null) {
        selectedCard = cardId ? Cards.getCardById(cardId) : null;
        materialCard = null;
        showEvolveModal();
    }

    /**
     * Show the evolve modal
     */
    function showEvolveModal() {
        const content = `
            <div class="evolve-container">
                <div class="evolve-header">
                    <h2>🔄 Evolve Card</h2>
                    <button class="modal-close-btn" id="evolve-close-btn">✕</button>
                </div>
                
                <div class="evolve-info-banner">
                    <span class="info-icon">ℹ️</span>
                    <span class="info-text">Combine 2 identical cards to increase stars. Cards must be at max level.</span>
                </div>
                
                <div class="evolve-main-section">
                    <div class="evolve-cards-display">
                        <div class="evolve-card-slot base" id="evolve-base-slot">
                            ${selectedCard ? renderEvolveCard(selectedCard, 'base') : renderEmptySlot('base')}
                        </div>
                        
                        <div class="evolve-plus">+</div>
                        
                        <div class="evolve-card-slot material" id="evolve-material-slot">
                            ${materialCard ? renderEvolveCard(materialCard, 'material') : renderEmptySlot('material')}
                        </div>
                        
                        <div class="evolve-equals">=</div>
                        
                        <div class="evolve-card-slot result" id="evolve-result-slot">
                            ${renderResultSlot()}
                        </div>
                    </div>
                </div>
                
                <div class="evolve-stages" id="evolve-stages">
                    ${renderEvolutionStages()}
                </div>
                
                <div class="evolve-requirements" id="evolve-requirements">
                    ${renderRequirements()}
                </div>
                
                <div class="evolve-actions">
                    <button class="btn btn-secondary" id="btn-clear-evolve">Clear</button>
                    <button class="btn btn-gold" id="btn-evolve" ${canEvolve() ? '' : 'disabled'}>
                        🔄 Evolve
                    </button>
                </div>
                
                <div class="evolve-cards-section">
                    <div class="evolve-cards-header">
                        <span>Select Cards</span>
                        <span class="evolve-hint">${selectedCard ? 'Select material card' : 'Select base card'}</span>
                    </div>
                    <div class="evolve-cards-list" id="evolve-cards-list">
                        ${renderCardsList()}
                    </div>
                </div>
            </div>
        `;

        evolveModal = UI.showModal(content, {
            showClose: false,
            closeOnOverlay: false,
            className: 'evolve-modal'
        });

        addEvolveStyles();
        setupEvolveEvents();
    }

    /**
     * Render evolve card in slot
     */
    function renderEvolveCard(card, slotType) {
        const rarityColors = {
            'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db',
            'SSR': '#9b59b6', 'UR': '#f39c12'
        };
        const color = rarityColors[card.rarity];
        
        let starsHtml = '';
        for (let i = 0; i < (card.stars || 1); i++) starsHtml += '★';
        
        const maxLevel = Cards.getMaxLevel(card.rarity);
        const isMaxLevel = card.level >= maxLevel;
        
        return `
            <div class="evolve-card ${slotType}" style="border-color: ${color}">
                <div class="evolve-card-portrait">${card.portrait || '🦸'}</div>
                <div class="evolve-card-stars" style="color: #ffd700">${starsHtml}</div>
                <div class="evolve-card-name" style="color: ${color}">${card.name}</div>
                <div class="evolve-card-level ${isMaxLevel ? 'max' : ''}">
                    Lv.${card.level}/${maxLevel}
                    ${isMaxLevel ? '✓' : ''}
                </div>
                <button class="evolve-card-remove" data-slot="${slotType}">✕</button>
            </div>
        `;
    }

    /**
     * Render empty slot
     */
    function renderEmptySlot(slotType) {
        const label = slotType === 'base' ? 'Base Card' : 'Material Card';
        return `
            <div class="evolve-slot-empty">
                <span class="slot-icon">📦</span>
                <span class="slot-label">${label}</span>
            </div>
        `;
    }

    /**
     * Render result slot
     */
    function renderResultSlot() {
        if (!selectedCard || !materialCard) {
            return `
                <div class="evolve-slot-empty result">
                    <span class="slot-icon">❓</span>
                    <span class="slot-label">Result</span>
                </div>
            `;
        }
        
        const rarityColors = {
            'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db',
            'SSR': '#9b59b6', 'UR': '#f39c12'
        };
        const color = rarityColors[selectedCard.rarity];
        const newStars = selectedCard.stars + 1;
        
        let starsHtml = '';
        for (let i = 0; i < newStars; i++) starsHtml += '★';
        
        const stage = CONFIG.evolutionStages[newStars - 1];
        
        // Calculate new stats
        const statMultiplier = 1 + CONFIG.statBoostPerStar;
        const newAttack = Math.floor(selectedCard.attack * statMultiplier);
        const newDefense = Math.floor(selectedCard.defense * statMultiplier);
        
        return `
            <div class="evolve-card result" style="border-color: ${stage.color}; box-shadow: 0 0 20px ${stage.color}40">
                <div class="evolve-result-glow"></div>
                <div class="evolve-card-portrait">${selectedCard.portrait || '🦸'}</div>
                <div class="evolve-card-stars" style="color: ${stage.color}">${starsHtml}</div>
                <div class="evolve-card-stage" style="color: ${stage.color}">${stage.name}</div>
                <div class="evolve-card-name" style="color: ${color}">${selectedCard.name}</div>
                <div class="evolve-stat-preview">
                    <span class="stat-up">⚔️ ${Utils.formatNumber(newAttack)}</span>
                    <span class="stat-up">🛡️ ${Utils.formatNumber(newDefense)}</span>
                </div>
            </div>
        `;
    }

    /**
     * Render evolution stages display
     */
    function renderEvolutionStages() {
        if (!selectedCard) {
            return `<div class="stages-empty">Select a card to see evolution path</div>`;
        }
        
        const currentStars = selectedCard.stars || 1;
        
        return `
            <div class="stages-title">Evolution Path</div>
            <div class="stages-track">
                ${CONFIG.evolutionStages.map((stage, i) => {
                    const starNum = i + 1;
                    let stateClass = '';
                    if (starNum < currentStars) stateClass = 'completed';
                    else if (starNum === currentStars) stateClass = 'current';
                    else if (starNum === currentStars + 1) stateClass = 'next';
                    else stateClass = 'locked';
                    
                    return `
                        <div class="stage-node ${stateClass}" style="--stage-color: ${stage.color}">
                            <div class="stage-icon">${stage.icon}</div>
                            <div class="stage-name">${stage.name}</div>
                            ${stateClass === 'completed' ? '<span class="stage-check">✓</span>' : ''}
                        </div>
                        ${i < 4 ? '<div class="stage-connector"></div>' : ''}
                    `;
                }).join('')}
            </div>
        `;
    }

    /**
     * Render requirements
     */
    function renderRequirements() {
        if (!selectedCard) {
            return '';
        }
        
        const maxLevel = Cards.getMaxLevel(selectedCard.rarity);
        const isMaxLevel = selectedCard.level >= maxLevel;
        const isMaxStars = (selectedCard.stars || 1) >= CONFIG.maxStars;
        const hasMaterial = materialCard !== null;
        const goldCost = calculateGoldCost();
        const currentGold = GameState.get('resources.gold') || 0;
        const canAffordGold = currentGold >= goldCost;
        
        let requirements = [];
        
        // Max level requirement
        requirements.push({
            label: 'Base card at max level',
            met: isMaxLevel,
            current: `Lv.${selectedCard.level}`,
            required: `Lv.${maxLevel}`
        });
        
        // Not max stars requirement
        requirements.push({
            label: 'Not at max stars',
            met: !isMaxStars,
            current: `${selectedCard.stars || 1}★`,
            required: `< ${CONFIG.maxStars}★`
        });
        
        // Material card requirement
        requirements.push({
            label: 'Identical material card',
            met: hasMaterial,
            current: hasMaterial ? '✓' : 'None',
            required: 'Same card'
        });
        
        // Gold requirement
        requirements.push({
            label: 'Gold',
            met: canAffordGold,
            current: Utils.formatNumber(currentGold),
            required: Utils.formatNumber(goldCost)
        });
        
        return `
            <div class="requirements-title">Requirements</div>
            <div class="requirements-list">
                ${requirements.map(req => `
                    <div class="requirement-item ${req.met ? 'met' : 'unmet'}">
                        <span class="req-check">${req.met ? '✓' : '✗'}</span>
                        <span class="req-label">${req.label}</span>
                        <span class="req-value">${req.current} / ${req.required}</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Render cards list
     */
    function renderCardsList() {
        const allCards = Cards.getAllCards();
        
        if (allCards.length === 0) {
            return `
                <div class="cards-empty">
                    <span>No cards available</span>
                </div>
            `;
        }
        
        // Filter and sort cards
        let filteredCards = [...allCards];
        
        // If we have a base card selected, only show identical cards for material
        if (selectedCard) {
            filteredCards = filteredCards.filter(card => {
                // Don't show the selected card
                if (card.id === selectedCard.id) return false;
                // Only show same template for material
                return card.templateId === selectedCard.templateId;
            });
        }
        
        // Sort by stars (higher first), then level
        filteredCards.sort((a, b) => {
            const starDiff = (b.stars || 1) - (a.stars || 1);
            if (starDiff !== 0) return starDiff;
            return (b.level || 1) - (a.level || 1);
        });
        
        if (selectedCard && filteredCards.length === 0) {
            return `
                <div class="cards-empty">
                    <span class="empty-icon">😕</span>
                    <span>No duplicate cards available</span>
                    <span class="empty-hint">You need another "${selectedCard.name}" to evolve</span>
                </div>
            `;
        }
        
        const rarityColors = {
            'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db',
            'SSR': '#9b59b6', 'UR': '#f39c12'
        };
        
        // If no base selected, show all unique template cards
        if (!selectedCard) {
            // Group by templateId and show only cards that have duplicates or can evolve
            const templateGroups = {};
            allCards.forEach(card => {
                if (!templateGroups[card.templateId]) {
                    templateGroups[card.templateId] = [];
                }
                templateGroups[card.templateId].push(card);
            });
            
            filteredCards = Object.values(templateGroups)
                .filter(group => group.length >= 1) // Show all for selection
                .map(group => group.sort((a, b) => (b.stars || 1) - (a.stars || 1))[0]); // Get highest starred
        }
        
        return filteredCards.map(card => {
            const color = rarityColors[card.rarity];
            const maxLevel = Cards.getMaxLevel(card.rarity);
            const isMaxLevel = card.level >= maxLevel;
            const isMaxStars = (card.stars || 1) >= CONFIG.maxStars;
            const isSelected = selectedCard && selectedCard.id === card.id;
            const isMaterial = materialCard && materialCard.id === card.id;
            const isLocked = card.locked;
            const isInDeck = isCardInAnyDeck(card.id);
            
            // Count duplicates for this template
            const duplicateCount = allCards.filter(c => c.templateId === card.templateId).length;
            
            let starsHtml = '';
            for (let i = 0; i < (card.stars || 1); i++) starsHtml += '★';
            
            let statusClass = '';
            let statusText = '';
            
            if (isSelected) {
                statusClass = 'is-base';
                statusText = 'Base';
            } else if (isMaterial) {
                statusClass = 'is-material';
                statusText = 'Material';
            } else if (isLocked) {
                statusClass = 'is-locked';
                statusText = '🔒';
            } else if (isMaxStars) {
                statusClass = 'is-maxed';
                statusText = 'MAX';
            }
            
            return `
                <div class="evolve-card-item ${statusClass}" data-card-id="${card.id}" 
                     style="border-color: ${color}">
                    <div class="card-portrait">${card.portrait || '🦸'}</div>
                    <div class="card-info">
                        <div class="card-stars" style="color: #ffd700">${starsHtml}</div>
                        <div class="card-name" style="color: ${color}">${card.name}</div>
                        <div class="card-meta">
                            <span class="${isMaxLevel ? 'max-level' : ''}">Lv.${card.level}/${maxLevel}</span>
                            <span class="card-rarity">${card.rarity}</span>
                            ${!selectedCard && duplicateCount > 1 ? `<span class="dup-count">x${duplicateCount}</span>` : ''}
                        </div>
                    </div>
                    ${statusText ? `<span class="card-status ${statusClass}">${statusText}</span>` : ''}
                </div>
            `;
        }).join('');
    }

    /**
     * Check if card is in any deck
     */
    function isCardInAnyDeck(cardId) {
        const attackDeck = GameState.get('decks.attack.cards') || [];
        const defenseDeck = GameState.get('decks.defense.cards') || [];
        return attackDeck.includes(cardId) || defenseDeck.includes(cardId);
    }

    /**
     * Calculate gold cost for evolution
     */
    function calculateGoldCost() {
        if (!selectedCard) return 0;
        
        const baseCost = CONFIG.goldCostBase;
        const starCost = (selectedCard.stars || 1) * CONFIG.goldCostPerStar;
        const rarityCost = CONFIG.goldCostPerRarity[selectedCard.rarity] || 1;
        
        return (baseCost + starCost) * rarityCost;
    }

    /**
     * Check if can evolve
     */
    function canEvolve() {
        if (!selectedCard || !materialCard) return false;
        
        // Check max level
        const maxLevel = Cards.getMaxLevel(selectedCard.rarity);
        if (selectedCard.level < maxLevel) return false;
        
        // Check max stars
        if ((selectedCard.stars || 1) >= CONFIG.maxStars) return false;
        
        // Check gold
        const cost = calculateGoldCost();
        const currentGold = GameState.get('resources.gold') || 0;
        if (currentGold < cost) return false;
        
        // Check same template
        if (selectedCard.templateId !== materialCard.templateId) return false;
        
        return true;
    }

    /**
     * Setup evolve events
     */
    function setupEvolveEvents() {
        // Close button
        document.getElementById('evolve-close-btn')?.addEventListener('click', () => {
            UI.hideModal(evolveModal);
            evolveModal = null;
            selectedCard = null;
            materialCard = null;
        });

        // Clear button
        document.getElementById('btn-clear-evolve')?.addEventListener('click', () => {
            selectedCard = null;
            materialCard = null;
            updateEvolveUI();
            Utils.vibrate(20);
        });

        // Evolve button
        document.getElementById('btn-evolve')?.addEventListener('click', () => {
            performEvolve();
        });

        // Remove buttons on cards
        document.querySelectorAll('.evolve-card-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const slot = btn.dataset.slot;
                if (slot === 'base') {
                    selectedCard = null;
                    materialCard = null;
                } else if (slot === 'material') {
                    materialCard = null;
                }
                updateEvolveUI();
                Utils.vibrate(20);
            });
        });

        // Card list items
        document.querySelectorAll('.evolve-card-item').forEach(item => {
            item.addEventListener('click', () => {
                const cardId = item.dataset.cardId;
                handleCardClick(cardId);
            });
        });
    }

    /**
     * Handle card click
     */
    function handleCardClick(cardId) {
        const card = Cards.getCardById(cardId);
        if (!card) return;
        
        // Can't use locked cards
        if (card.locked) {
            UI.showToast('Card is locked!', 'warning');
            return;
        }
        
        // If no base selected, set as base
        if (!selectedCard) {
            // Check if at max stars
            if ((card.stars || 1) >= CONFIG.maxStars) {
                UI.showToast('Card is already at max stars!', 'warning');
                return;
            }
            
            selectedCard = card;
            updateEvolveUI();
            Utils.vibrate(20);
            return;
        }
        
        // If clicking the base card, deselect
        if (selectedCard.id === cardId) {
            selectedCard = null;
            materialCard = null;
            updateEvolveUI();
            Utils.vibrate(20);
            return;
        }
        
        // If clicking existing material, deselect it
        if (materialCard && materialCard.id === cardId) {
            materialCard = null;
            updateEvolveUI();
            Utils.vibrate(20);
            return;
        }
        
        // Check if same template as base
        if (card.templateId !== selectedCard.templateId) {
            UI.showToast('Must be the same card!', 'warning');
            return;
        }
        
        // Warn if in deck
        if (isCardInAnyDeck(cardId)) {
            UI.showToast('Warning: Card is in a deck!', 'warning');
        }
        
        // Set as material
        materialCard = card;
        updateEvolveUI();
        Utils.vibrate(20);
    }

    /**
     * Update evolve UI
     */
    function updateEvolveUI() {
        // Update base slot
        const baseSlot = document.getElementById('evolve-base-slot');
        if (baseSlot) {
            baseSlot.innerHTML = selectedCard ? renderEvolveCard(selectedCard, 'base') : renderEmptySlot('base');
        }
        
        // Update material slot
        const materialSlot = document.getElementById('evolve-material-slot');
        if (materialSlot) {
            materialSlot.innerHTML = materialCard ? renderEvolveCard(materialCard, 'material') : renderEmptySlot('material');
        }
        
        // Update result slot
        const resultSlot = document.getElementById('evolve-result-slot');
        if (resultSlot) {
            resultSlot.innerHTML = renderResultSlot();
        }
        
        // Update stages
        const stages = document.getElementById('evolve-stages');
        if (stages) {
            stages.innerHTML = renderEvolutionStages();
        }
        
        // Update requirements
        const requirements = document.getElementById('evolve-requirements');
        if (requirements) {
            requirements.innerHTML = renderRequirements();
        }
        
        // Update cards list
        const cardsList = document.getElementById('evolve-cards-list');
        if (cardsList) {
            cardsList.innerHTML = renderCardsList();
        }
        
        // Update hint
        const hint = document.querySelector('.evolve-hint');
        if (hint) {
            hint.textContent = selectedCard ? 'Select material card' : 'Select base card';
        }
        
        // Update evolve button
        const evolveBtn = document.getElementById('btn-evolve');
        if (evolveBtn) {
            evolveBtn.disabled = !canEvolve();
        }
        
        // Re-setup events
        setupEvolveEvents();
    }

    /**
     * Perform evolution
     */
    function performEvolve() {
        if (!canEvolve()) {
            UI.showToast('Cannot evolve!', 'error');
            return;
        }
        
        const cost = calculateGoldCost();
        const oldStars = selectedCard.stars || 1;
        const newStars = oldStars + 1;
        const stage = CONFIG.evolutionStages[newStars - 1];
        
        // Deduct gold
        GameState.decrement('resources.gold', cost);
        
        // Remove material card from collection (and decks)
        Cards.removeCardFromCollection(materialCard.id);
        
        // Upgrade the base card
        selectedCard.stars = newStars;
        
        // Reset level to 1 but keep accumulated stats bonus
        // Actually, let's keep level and recalculate with new star multiplier
        Cards.recalculateStats(selectedCard);
        
        // Update the card in collection
        Cards.updateCard(selectedCard);
        
        // Update stats
        GameState.increment('statistics.cardsEvolved', 1);
        
        // Show result
        showEvolveResult(selectedCard, oldStars, newStars, stage);
        
        // Clear material
        materialCard = null;
        
        // Refresh selected card data
        selectedCard = Cards.getCardById(selectedCard.id);
        
        // Recalculate battle power
        if (typeof UI !== 'undefined' && UI.recalculateBattlePower) {
            UI.recalculateBattlePower();
        }
        
        Utils.vibrate([50, 30, 50, 30, 100, 50, 150]);
    }

    /**
     * Show evolution result
     */
    function showEvolveResult(card, oldStars, newStars, stage) {
        let oldStarsHtml = '';
        for (let i = 0; i < oldStars; i++) oldStarsHtml += '★';
        
        let newStarsHtml = '';
        for (let i = 0; i < newStars; i++) newStarsHtml += '★';
        
        const rarityColors = {
            'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db',
            'SSR': '#9b59b6', 'UR': '#f39c12'
        };
        const color = rarityColors[card.rarity];
        
        const content = `
            <div class="evolve-result">
                <div class="result-effects">
                    <div class="result-particles"></div>
                </div>
                <div class="result-icon">${card.portrait || '🦸'}</div>
                <h2 class="result-title" style="color: ${stage.color}">EVOLUTION COMPLETE!</h2>
                <div class="result-stage" style="color: ${stage.color}">${stage.name}</div>
                <div class="result-card-name" style="color: ${color}">${card.name}</div>
                
                <div class="result-stars-change">
                    <span class="old-stars">${oldStarsHtml}</span>
                    <span class="arrow">→</span>
                    <span class="new-stars" style="color: ${stage.color}">${newStarsHtml}</span>
                </div>
                
                <div class="result-stats">
                    <div class="stat-row">
                        <span class="stat-label">⚔️ ATK</span>
                        <span class="stat-value" style="color: #f87171">${Utils.formatNumber(card.attack)}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-label">🛡️ DEF</span>
                        <span class="stat-value" style="color: #60a5fa">${Utils.formatNumber(card.defense)}</span>
                    </div>
                    <div class="stat-row">
                        <span class="stat-label">❤️ HP</span>
                        <span class="stat-value" style="color: #4ade80">${Utils.formatNumber(card.hp)}</span>
                    </div>
                </div>
                
                ${newStars >= CONFIG.maxStars ? `
                    <div class="max-evolution-banner">
                        <span>🌟 MAXIMUM EVOLUTION REACHED! 🌟</span>
                    </div>
                ` : ''}
                
                <button class="btn btn-primary btn-block" id="btn-result-ok">Amazing!</button>
            </div>
        `;
        
        const resultModal = UI.showModal(content, { showClose: false, className: 'evolve-result-modal' });
        
        resultModal.querySelector('#btn-result-ok').addEventListener('click', () => {
            UI.hideModal(resultModal);
            updateEvolveUI();
        });
    }

    /**
     * Add evolve-specific styles
     */
    function addEvolveStyles() {
        if (document.getElementById('evolve-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'evolve-styles';
        style.textContent = `
            .evolve-modal .modal-container {
                width: 95%;
                max-width: 420px;
                max-height: 90vh;
                overflow: hidden;
            }
            .evolve-modal .modal-content {
                padding: 0;
            }
            .evolve-container {
                display: flex;
                flex-direction: column;
                height: 100%;
                max-height: 85vh;
                overflow: hidden;
            }
            .evolve-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px 16px;
                background: linear-gradient(180deg, #4a3a0a 0%, #2d1b0a 100%);
                border-bottom: 2px solid #f39c12;
            }
            .evolve-header h2 {
                color: #ffd700;
                font-size: 18px;
            }
            .evolve-info-banner {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 10px 16px;
                background: rgba(243, 156, 18, 0.1);
                border-bottom: 1px solid rgba(243, 156, 18, 0.3);
                font-size: 11px;
                color: #f39c12;
            }
            .evolve-main-section {
                padding: 16px;
                background: rgba(0,0,0,0.2);
            }
            .evolve-cards-display {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
            }
            .evolve-card-slot {
                width: 80px;
                min-height: 110px;
            }
            .evolve-card {
                width: 100%;
                height: 100%;
                padding: 8px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border: 2px solid;
                border-radius: 10px;
                text-align: center;
                position: relative;
            }
            .evolve-card.result {
                background: linear-gradient(180deg, #3d2b1e 0%, #1a0a0e 100%);
                position: relative;
                overflow: hidden;
            }
            .evolve-result-glow {
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: radial-gradient(circle at center, rgba(255,215,0,0.2) 0%, transparent 70%);
                animation: resultGlow 2s ease-in-out infinite;
            }
            @keyframes resultGlow {
                0%, 100% { opacity: 0.5; }
                50% { opacity: 1; }
            }
            .evolve-card-portrait {
                font-size: 32px;
                margin-bottom: 4px;
            }
            .evolve-card-stars {
                font-size: 10px;
                margin-bottom: 2px;
            }
            .evolve-card-stage {
                font-size: 9px;
                font-weight: bold;
                margin-bottom: 2px;
            }
            .evolve-card-name {
                font-size: 9px;
                font-weight: bold;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                margin-bottom: 4px;
            }
            .evolve-card-level {
                font-size: 9px;
                color: #a0a0a0;
            }
            .evolve-card-level.max {
                color: #4ade80;
            }
            .evolve-card-remove {
                position: absolute;
                top: -6px;
                right: -6px;
                width: 18px;
                height: 18px;
                background: #ef4444;
                border: none;
                border-radius: 50%;
                color: #fff;
                font-size: 10px;
                cursor: pointer;
            }
            .evolve-stat-preview {
                display: flex;
                flex-direction: column;
                gap: 2px;
                font-size: 9px;
                margin-top: 4px;
            }
            .stat-up {
                color: #4ade80;
            }
            .evolve-slot-empty {
                width: 100%;
                height: 110px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                background: rgba(0,0,0,0.3);
                border: 2px dashed #5d3b8e;
                border-radius: 10px;
            }
            .slot-icon {
                font-size: 24px;
                margin-bottom: 4px;
            }
            .slot-label {
                font-size: 10px;
                color: #606080;
            }
            .evolve-plus, .evolve-equals {
                font-size: 20px;
                color: #ffd700;
                font-weight: bold;
            }
            .evolve-stages {
                padding: 12px 16px;
                background: rgba(0,0,0,0.2);
                border-top: 1px solid rgba(107, 63, 160, 0.3);
            }
            .stages-title {
                font-size: 11px;
                color: #a0a0a0;
                margin-bottom: 10px;
            }
            .stages-empty {
                text-align: center;
                color: #606080;
                font-size: 12px;
                padding: 8px;
            }
            .stages-track {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 4px;
            }
            .stage-node {
                display: flex;
                flex-direction: column;
                align-items: center;
                padding: 6px;
                border-radius: 6px;
                background: rgba(0,0,0,0.3);
                border: 1px solid #333;
                position: relative;
                min-width: 50px;
            }
            .stage-node.completed {
                border-color: var(--stage-color);
                background: rgba(34, 197, 94, 0.1);
            }
            .stage-node.current {
                border-color: var(--stage-color);
                box-shadow: 0 0 10px var(--stage-color);
            }
            .stage-node.next {
                border-color: var(--stage-color);
                border-style: dashed;
                animation: nextPulse 2s ease-in-out infinite;
            }
            @keyframes nextPulse {
                0%, 100% { opacity: 0.6; }
                50% { opacity: 1; }
            }
            .stage-node.locked {
                opacity: 0.4;
            }
            .stage-icon {
                font-size: 10px;
            }
            .stage-name {
                font-size: 8px;
                color: #a0a0a0;
                margin-top: 2px;
            }
            .stage-check {
                position: absolute;
                top: -4px;
                right: -4px;
                font-size: 10px;
                color: #4ade80;
            }
            .stage-connector {
                width: 8px;
                height: 2px;
                background: #333;
            }
            .evolve-requirements {
                padding: 12px 16px;
                background: rgba(0,0,0,0.2);
                border-top: 1px solid rgba(107, 63, 160, 0.3);
            }
            .requirements-title {
                font-size: 11px;
                color: #a0a0a0;
                margin-bottom: 8px;
            }
            .requirements-list {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .requirement-item {
                display: flex;
                align-items: center;
                gap: 8px;
                font-size: 12px;
                padding: 6px 8px;
                background: rgba(0,0,0,0.3);
                border-radius: 6px;
            }
            .requirement-item.met {
                border-left: 3px solid #22c55e;
            }
            .requirement-item.unmet {
                border-left: 3px solid #ef4444;
            }
            .req-check {
                font-size: 14px;
            }
            .requirement-item.met .req-check {
                color: #22c55e;
            }
            .requirement-item.unmet .req-check {
                color: #ef4444;
            }
            .req-label {
                flex: 1;
                color: #c0c0c0;
            }
            .req-value {
                font-size: 11px;
                color: #808080;
            }
            .evolve-actions {
                display: flex;
                gap: 8px;
                padding: 12px 16px;
                background: rgba(0,0,0,0.2);
            }
            .evolve-actions .btn {
                flex: 1;
            }
            .evolve-cards-section {
                flex: 1;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }
            .evolve-cards-header {
                display: flex;
                justify-content: space-between;
                padding: 10px 16px;
                font-size: 13px;
                font-weight: bold;
                color: #ffd700;
                background: rgba(0,0,0,0.3);
            }
            .evolve-hint {
                font-size: 11px;
                color: #a0a0a0;
                font-weight: normal;
            }
            .evolve-cards-list {
                flex: 1;
                overflow-y: auto;
                padding: 8px;
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .cards-empty {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 40px;
                color: #606080;
                text-align: center;
            }
            .empty-icon {
                font-size: 32px;
                margin-bottom: 8px;
            }
            .empty-hint {
                font-size: 11px;
                color: #404060;
                margin-top: 4px;
            }
            .evolve-card-item {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 10px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border: 2px solid;
                border-radius: 8px;
                cursor: pointer;
                transition: all 0.2s ease;
            }
            .evolve-card-item:active {
                transform: scale(0.98);
            }
            .evolve-card-item.is-base {
                background: linear-gradient(180deg, #4a3a0a 0%, #2e2a0a 100%);
                border-color: #f39c12 !important;
            }
            .evolve-card-item.is-material {
                background: linear-gradient(180deg, #1b4a2e 0%, #0a2e1a 100%);
                border-color: #22c55e !important;
            }
            .evolve-card-item.is-locked,
            .evolve-card-item.is-maxed {
                opacity: 0.5;
            }
            .card-portrait {
                font-size: 28px;
                width: 40px;
                height: 40px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: rgba(0,0,0,0.3);
                border-radius: 6px;
            }
            .card-info {
                flex: 1;
                min-width: 0;
            }
            .card-stars {
                font-size: 10px;
            }
            .card-name {
                font-size: 13px;
                font-weight: bold;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .card-meta {
                display: flex;
                gap: 8px;
                font-size: 11px;
                color: #a0a0a0;
            }
            .max-level {
                color: #4ade80;
            }
            .dup-count {
                color: #60a5fa;
                font-weight: bold;
            }
            .card-status {
                font-size: 10px;
                padding: 4px 8px;
                border-radius: 4px;
                font-weight: bold;
            }
            .card-status.is-base {
                background: #f39c12;
                color: #1a0a2e;
            }
            .card-status.is-material {
                background: #22c55e;
                color: #fff;
            }
            .card-status.is-maxed {
                background: #ffd700;
                color: #1a0a2e;
            }
            
            /* Evolution Result Modal */
            .evolve-result-modal .modal-container {
                background: linear-gradient(180deg, #2d1b0a 0%, #1a0a00 100%);
                border-color: #f39c12;
            }
            .evolve-result {
                padding: 24px;
                text-align: center;
                position: relative;
            }
            .result-effects {
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                overflow: hidden;
                pointer-events: none;
            }
            .result-particles {
                position: absolute;
                top: 50%;
                left: 50%;
                width: 200%;
                height: 200%;
                transform: translate(-50%, -50%);
                background: radial-gradient(circle at center, rgba(255,215,0,0.2) 0%, transparent 50%);
                animation: resultPulse 2s ease-in-out infinite;
            }
            @keyframes resultPulse {
                0%, 100% { transform: translate(-50%, -50%) scale(0.8); opacity: 0.5; }
                50% { transform: translate(-50%, -50%) scale(1.2); opacity: 1; }
            }
            .result-icon {
                font-size: 72px;
                margin-bottom: 12px;
                animation: resultBounce 0.5s ease-out;
            }
            @keyframes resultBounce {
                0% { transform: scale(0.5); opacity: 0; }
                60% { transform: scale(1.2); }
                100% { transform: scale(1); opacity: 1; }
            }
            .result-title {
                font-size: 22px;
                font-weight: bold;
                text-shadow: 0 0 20px currentColor;
                margin-bottom: 4px;
            }
            .result-stage {
                font-size: 16px;
                font-weight: bold;
                margin-bottom: 8px;
            }
            .result-card-name {
                font-size: 14px;
                font-weight: bold;
                margin-bottom: 16px;
            }
            .result-stars-change {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 12px;
                font-size: 20px;
                margin-bottom: 20px;
            }
            .old-stars {
                color: #808080;
            }
            .arrow {
                color: #ffd700;
            }
            .new-stars {
                animation: starsGlow 1s ease-in-out infinite;
            }
            @keyframes starsGlow {
                0%, 100% { text-shadow: 0 0 10px currentColor; }
                50% { text-shadow: 0 0 20px currentColor, 0 0 30px currentColor; }
            }
            .result-stats {
                background: rgba(0,0,0,0.3);
                border-radius: 12px;
                padding: 16px;
                margin-bottom: 16px;
            }
            .stat-row {
                display: flex;
                justify-content: space-between;
                padding: 6px 0;
                border-bottom: 1px solid rgba(255,255,255,0.1);
            }
            .stat-row:last-child {
                border-bottom: none;
            }
            .stat-label {
                color: #a0a0a0;
            }
            .stat-value {
                font-weight: bold;
            }
            .max-evolution-banner {
                padding: 12px;
                background: linear-gradient(90deg, rgba(255,215,0,0.2) 0%, rgba(243,156,18,0.3) 50%, rgba(255,215,0,0.2) 100%);
                border: 1px solid #ffd700;
                border-radius: 8px;
                margin-bottom: 16px;
                color: #ffd700;
                font-weight: bold;
                animation: maxBanner 2s ease-in-out infinite;
            }
            @keyframes maxBanner {
                0%, 100% { box-shadow: 0 0 10px rgba(255,215,0,0.3); }
                50% { box-shadow: 0 0 20px rgba(255,215,0,0.6); }
            }
        `;
        document.head.appendChild(style);
    }

    // Public API
    return {
        init,
        openWithCard,
        showEvolveModal,
        CONFIG
    };
})();
