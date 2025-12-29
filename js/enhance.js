/**
 * Enhance Module
 * Handles card enhancement/leveling system by feeding other cards
 */
const Enhance = (function() {
    
    // Enhancement configuration
    const CONFIG = {
        baseGoldCost: 100,
        goldCostPerLevel: 50,
        expPerRarity: {
            'N': 100,
            'R': 300,
            'SR': 800,
            'SSR': 2000,
            'UR': 5000
        },
        expPerLevel: 20,
        maxMaterialSlots: 5,
        samElementBonus: 1.5,
        greatSuccessChance: 0.1,
        greatSuccessMultiplier: 1.5
    };

    // Current enhancement state
    let selectedCard = null;
    let materialCards = [];
    let enhanceModal = null;

    /**
     * Initialize enhance module
     */
    function init() {
        console.log('[Enhance] Module ready');
    }

    /**
     * Open enhance screen with optional pre-selected card
     */
    function openWithCard(cardId = null) {
        selectedCard = cardId ? Cards.getCardById(cardId) : null;
        materialCards = [];
        showEnhanceModal();
    }

    /**
     * Show the enhance modal
     */
    function showEnhanceModal() {
        const content = `
            <div class="enhance-container">
                <div class="enhance-header">
                    <h2>⬆️ Enhance Card</h2>
                    <button class="modal-close-btn" id="enhance-close-btn">✕</button>
                </div>
                
                <div class="enhance-main-section">
                    <div class="enhance-target-area" id="enhance-target-area">
                        ${selectedCard ? renderTargetCard(selectedCard) : renderEmptyTarget()}
                    </div>
                    
                    <div class="enhance-arrow">⬆️</div>
                    
                    <div class="enhance-materials-area">
                        <div class="materials-title">Material Cards</div>
                        <div class="materials-slots" id="enhance-material-slots">
                            ${renderMaterialSlots()}
                        </div>
                    </div>
                </div>
                
                <div class="enhance-preview" id="enhance-preview">
                    ${renderEnhancePreview()}
                </div>
                
                <div class="enhance-cost" id="enhance-cost">
                    ${renderEnhanceCost()}
                </div>
                
                <div class="enhance-actions">
                    <button class="btn btn-secondary" id="btn-clear-materials">Clear All</button>
                    <button class="btn btn-primary" id="btn-enhance" ${canEnhance() ? '' : 'disabled'}>
                        Enhance
                    </button>
                </div>
                
                <div class="enhance-cards-section">
                    <div class="enhance-cards-header">
                        <span>Select Card to Enhance</span>
                    </div>
                    <div class="enhance-cards-list" id="enhance-cards-list">
                        ${renderCardsList()}
                    </div>
                </div>
            </div>
        `;

        enhanceModal = UI.showModal(content, {
            showClose: false,
            closeOnOverlay: false,
            className: 'enhance-modal'
        });

        addEnhanceStyles();
        setupEnhanceEvents();
    }

    /**
     * Render the target card area
     */
    function renderTargetCard(card) {
        const rarityColors = {
            'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db',
            'SSR': '#9b59b6', 'UR': '#f39c12'
        };
        const color = rarityColors[card.rarity];
        
        const expPercent = (card.exp / card.expToNext) * 100;
        const maxLevel = Cards.getMaxLevel(card.rarity);
        
        let starsHtml = '';
        for (let i = 0; i < (card.stars || 1); i++) starsHtml += '★';
        
        return `
            <div class="enhance-target-card" style="border-color: ${color}">
                <div class="target-portrait">${card.portrait || '🦸'}</div>
                <div class="target-info">
                    <div class="target-stars" style="color: #ffd700">${starsHtml}</div>
                    <div class="target-name" style="color: ${color}">${card.name}</div>
                    <div class="target-level">Lv.${card.level} / ${maxLevel}</div>
                    <div class="target-exp-bar">
                        <div class="target-exp-fill" style="width: ${expPercent}%"></div>
                        <span class="target-exp-text">${card.exp} / ${card.expToNext}</span>
                    </div>
                    <div class="target-stats">
                        <span class="stat-atk">⚔️ ${Utils.formatNumber(card.attack)}</span>
                        <span class="stat-def">🛡️ ${Utils.formatNumber(card.defense)}</span>
                    </div>
                </div>
                <button class="target-change-btn" id="btn-change-target">Change</button>
            </div>
        `;
    }

    /**
     * Render empty target slot
     */
    function renderEmptyTarget() {
        return `
            <div class="enhance-target-empty" id="enhance-target-empty">
                <span class="empty-icon">📦</span>
                <span class="empty-text">Select a card to enhance</span>
            </div>
        `;
    }

    /**
     * Render material slots
     */
    function renderMaterialSlots() {
        let html = '';
        
        for (let i = 0; i < CONFIG.maxMaterialSlots; i++) {
            const material = materialCards[i];
            
            if (material) {
                const rarityColors = {
                    'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db',
                    'SSR': '#9b59b6', 'UR': '#f39c12'
                };
                html += `
                    <div class="material-slot filled" style="border-color: ${rarityColors[material.rarity]}" data-index="${i}">
                        <span class="material-portrait">${material.portrait || '🦸'}</span>
                        <span class="material-exp">+${calculateCardExp(material)}</span>
                        <button class="material-remove" data-index="${i}">✕</button>
                    </div>
                `;
            } else {
                html += `
                    <div class="material-slot empty" data-index="${i}">
                        <span class="slot-plus">+</span>
                    </div>
                `;
            }
        }
        
        return html;
    }

    /**
     * Render enhance preview
     */
    function renderEnhancePreview() {
        if (!selectedCard || materialCards.length === 0) {
            return `<div class="preview-empty">Add materials to see preview</div>`;
        }
        
        const totalExp = calculateTotalExp();
        const result = simulateEnhance(selectedCard, totalExp);
        
        const levelChange = result.newLevel - selectedCard.level;
        const atkChange = result.newAttack - selectedCard.attack;
        const defChange = result.newDefense - selectedCard.defense;
        
        return `
            <div class="preview-content">
                <div class="preview-title">Enhancement Preview</div>
                <div class="preview-stats">
                    <div class="preview-stat">
                        <span class="preview-label">Level</span>
                        <span class="preview-value">
                            ${selectedCard.level} → ${result.newLevel}
                            ${levelChange > 0 ? `<span class="change-positive">+${levelChange}</span>` : ''}
                        </span>
                    </div>
                    <div class="preview-stat">
                        <span class="preview-label">⚔️ ATK</span>
                        <span class="preview-value">
                            ${Utils.formatNumber(selectedCard.attack)} → ${Utils.formatNumber(result.newAttack)}
                            ${atkChange > 0 ? `<span class="change-positive">+${Utils.formatNumber(atkChange)}</span>` : ''}
                        </span>
                    </div>
                    <div class="preview-stat">
                        <span class="preview-label">🛡️ DEF</span>
                        <span class="preview-value">
                            ${Utils.formatNumber(selectedCard.defense)} → ${Utils.formatNumber(result.newDefense)}
                            ${defChange > 0 ? `<span class="change-positive">+${Utils.formatNumber(defChange)}</span>` : ''}
                        </span>
                    </div>
                </div>
                <div class="preview-exp">
                    Total EXP: <span class="exp-value">+${Utils.formatNumber(totalExp)}</span>
                </div>
            </div>
        `;
    }

    /**
     * Render enhance cost
     */
    function renderEnhanceCost() {
        if (!selectedCard || materialCards.length === 0) {
            return '';
        }
        
        const cost = calculateGoldCost();
        const currentGold = GameState.get('resources.gold') || 0;
        const canAfford = currentGold >= cost;
        
        return `
            <div class="cost-content ${canAfford ? '' : 'cannot-afford'}">
                <span class="cost-label">Cost:</span>
                <span class="cost-icon">💰</span>
                <span class="cost-value">${Utils.formatNumber(cost)}</span>
                ${!canAfford ? '<span class="cost-warning">Not enough gold!</span>' : ''}
            </div>
        `;
    }

    /**
     * Render available cards list
     */
    function renderCardsList() {
        const allCards = Cards.getAllCards();
        
        if (allCards.length === 0) {
            return `
                <div class="cards-empty">
                    <span>No cards available</span>
                    <span class="empty-hint">Summon cards first!</span>
                </div>
            `;
        }
        
        // Sort by rarity then level
        const sortedCards = [...allCards].sort((a, b) => {
            const rarityOrder = { 'UR': 0, 'SSR': 1, 'SR': 2, 'R': 3, 'N': 4 };
            const rarityDiff = rarityOrder[a.rarity] - rarityOrder[b.rarity];
            if (rarityDiff !== 0) return rarityDiff;
            return (b.level || 1) - (a.level || 1);
        });
        
        const rarityColors = {
            'N': '#808080', 'R': '#2ecc71', 'SR': '#3498db',
            'SSR': '#9b59b6', 'UR': '#f39c12'
        };
        
        return sortedCards.map(card => {
            const isSelected = selectedCard && selectedCard.id === card.id;
            const isMaterial = materialCards.some(m => m.id === card.id);
            const isLocked = card.locked;
            const isInDeck = isCardInAnyDeck(card.id);
            
            let statusClass = '';
            let statusText = '';
            
            if (isSelected) {
                statusClass = 'is-target';
                statusText = 'Target';
            } else if (isMaterial) {
                statusClass = 'is-material';
                statusText = 'Material';
            } else if (isLocked) {
                statusClass = 'is-locked';
                statusText = '🔒';
            } else if (isInDeck) {
                statusClass = 'is-in-deck';
                statusText = 'In Deck';
            }
            
            return `
                <div class="enhance-card-item ${statusClass}" data-card-id="${card.id}" 
                     style="border-color: ${rarityColors[card.rarity]}">
                    <div class="card-portrait">${card.portrait || '🦸'}</div>
                    <div class="card-info">
                        <div class="card-name" style="color: ${rarityColors[card.rarity]}">${card.name}</div>
                        <div class="card-meta">
                            <span>Lv.${card.level || 1}</span>
                            <span class="card-rarity">${card.rarity}</span>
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
     * Calculate EXP value of a card
     */
    function calculateCardExp(card) {
        let baseExp = CONFIG.expPerRarity[card.rarity] || 100;
        baseExp += (card.level - 1) * CONFIG.expPerLevel;
        
        // Same element bonus
        if (selectedCard && card.element === selectedCard.element) {
            baseExp = Math.floor(baseExp * CONFIG.samElementBonus);
        }
        
        return baseExp;
    }

    /**
     * Calculate total EXP from materials
     */
    function calculateTotalExp() {
        let total = 0;
        materialCards.forEach(card => {
            total += calculateCardExp(card);
        });
        return total;
    }

    /**
     * Calculate gold cost
     */
    function calculateGoldCost() {
        if (!selectedCard) return 0;
        
        let cost = CONFIG.baseGoldCost;
        cost += selectedCard.level * CONFIG.goldCostPerLevel;
        cost *= materialCards.length;
        
        return cost;
    }

    /**
     * Simulate enhance result
     */
    function simulateEnhance(card, expAmount) {
        // Create a copy to simulate
        const simCard = {
            ...card,
            level: card.level,
            exp: card.exp,
            expToNext: card.expToNext,
            attack: card.attack,
            defense: card.defense,
            baseAttack: card.baseAttack,
            baseDefense: card.baseDefense
        };
        
        // Add exp and level up
        simCard.exp += expAmount;
        const maxLevel = Cards.getMaxLevel(simCard.rarity);
        
        while (simCard.exp >= simCard.expToNext && simCard.level < maxLevel) {
            simCard.exp -= simCard.expToNext;
            simCard.level++;
            simCard.expToNext = Cards.calculateExpToNext(simCard.level, simCard.rarity);
        }
        
        // Cap exp at max level
        if (simCard.level >= maxLevel) {
            simCard.exp = 0;
            simCard.level = maxLevel;
        }
        
        // Recalculate stats
        const recalculated = Cards.recalculateStats({
            ...simCard,
            stars: card.stars,
            realm: card.realm
        });
        
        return {
            newLevel: simCard.level,
            newExp: simCard.exp,
            newExpToNext: simCard.expToNext,
            newAttack: recalculated.attack,
            newDefense: recalculated.defense
        };
    }

    /**
     * Check if can enhance
     */
    function canEnhance() {
        if (!selectedCard) return false;
        if (materialCards.length === 0) return false;
        
        const cost = calculateGoldCost();
        const currentGold = GameState.get('resources.gold') || 0;
        
        if (currentGold < cost) return false;
        
        // Check if at max level
        const maxLevel = Cards.getMaxLevel(selectedCard.rarity);
        if (selectedCard.level >= maxLevel) return false;
        
        return true;
    }

    /**
     * Setup enhance events
     */
    function setupEnhanceEvents() {
        // Close button
        document.getElementById('enhance-close-btn')?.addEventListener('click', () => {
            UI.hideModal(enhanceModal);
            enhanceModal = null;
            selectedCard = null;
            materialCards = [];
        });

        // Clear materials
        document.getElementById('btn-clear-materials')?.addEventListener('click', () => {
            materialCards = [];
            updateEnhanceUI();
            Utils.vibrate(20);
        });

        // Enhance button
        document.getElementById('btn-enhance')?.addEventListener('click', () => {
            performEnhance();
        });

        // Change target button
        document.getElementById('btn-change-target')?.addEventListener('click', () => {
            selectedCard = null;
            materialCards = [];
            updateEnhanceUI();
            Utils.vibrate(20);
        });

        // Material remove buttons
        document.querySelectorAll('.material-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const index = parseInt(btn.dataset.index);
                materialCards.splice(index, 1);
                updateEnhanceUI();
                Utils.vibrate(20);
            });
        });

        // Card list items
        document.querySelectorAll('.enhance-card-item').forEach(item => {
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
        
        // Can't use locked cards as material
        if (card.locked) {
            UI.showToast('Card is locked!', 'warning');
            return;
        }
        
        // If no target selected, set this as target
        if (!selectedCard) {
            selectedCard = card;
            updateEnhanceUI();
            Utils.vibrate(20);
            return;
        }
        
        // Can't add target as material
        if (selectedCard.id === cardId) {
            UI.showToast('This is the target card!', 'warning');
            return;
        }
        
        // Check if already a material
        const materialIndex = materialCards.findIndex(m => m.id === cardId);
        if (materialIndex > -1) {
            // Remove from materials
            materialCards.splice(materialIndex, 1);
            updateEnhanceUI();
            Utils.vibrate(20);
            return;
        }
        
        // Check material slots
        if (materialCards.length >= CONFIG.maxMaterialSlots) {
            UI.showToast('Material slots full!', 'warning');
            return;
        }
        
        // Warn if card is in deck
        if (isCardInAnyDeck(cardId)) {
            // Add anyway but warn
            UI.showToast('Warning: Card is in a deck!', 'warning');
        }
        
        // Add as material
        materialCards.push(card);
        updateEnhanceUI();
        Utils.vibrate(20);
    }

    /**
     * Update enhance UI
     */
    function updateEnhanceUI() {
        // Update target area
        const targetArea = document.getElementById('enhance-target-area');
        if (targetArea) {
            targetArea.innerHTML = selectedCard ? renderTargetCard(selectedCard) : renderEmptyTarget();
        }
        
        // Update material slots
        const materialSlots = document.getElementById('enhance-material-slots');
        if (materialSlots) {
            materialSlots.innerHTML = renderMaterialSlots();
        }
        
        // Update preview
        const preview = document.getElementById('enhance-preview');
        if (preview) {
            preview.innerHTML = renderEnhancePreview();
        }
        
        // Update cost
        const cost = document.getElementById('enhance-cost');
        if (cost) {
            cost.innerHTML = renderEnhanceCost();
        }
        
        // Update cards list
        const cardsList = document.getElementById('enhance-cards-list');
        if (cardsList) {
            cardsList.innerHTML = renderCardsList();
        }
        
        // Update enhance button
        const enhanceBtn = document.getElementById('btn-enhance');
        if (enhanceBtn) {
            enhanceBtn.disabled = !canEnhance();
        }
        
        // Re-setup events
        setupEnhanceEvents();
    }

    /**
     * Perform enhancement
     */
    function performEnhance() {
        if (!canEnhance()) {
            UI.showToast('Cannot enhance!', 'error');
            return;
        }
        
        const cost = calculateGoldCost();
        
        // Deduct gold
        GameState.decrement('resources.gold', cost);
        
        // Calculate exp with potential great success
        let totalExp = calculateTotalExp();
        const isGreatSuccess = Math.random() < CONFIG.greatSuccessChance;
        
        if (isGreatSuccess) {
            totalExp = Math.floor(totalExp * CONFIG.greatSuccessMultiplier);
        }
        
        // Apply exp to card
        const levelsGained = Cards.addExp(selectedCard, totalExp);
        
        // Remove material cards
        materialCards.forEach(material => {
            Cards.removeCardFromCollection(material.id);
        });
        
        // Update the card in collection
        Cards.updateCard(selectedCard);
        
        // Update stats
        GameState.increment('statistics.cardsEnhanced', materialCards.length);
        
        // Show result
        showEnhanceResult(levelsGained, totalExp, isGreatSuccess);
        
        // Clear materials and update UI
        materialCards = [];
        
        // Refresh selected card data
        selectedCard = Cards.getCardById(selectedCard.id);
        
        updateEnhanceUI();
        
        // Recalculate battle power
        if (typeof UI !== 'undefined' && UI.recalculateBattlePower) {
            UI.recalculateBattlePower();
        }
        
        Utils.vibrate(isGreatSuccess ? [50, 30, 50, 30, 100] : [50, 30, 50]);
    }

    /**
     * Show enhance result modal
     */
    function showEnhanceResult(levelsGained, expGained, isGreatSuccess) {
        const content = `
            <div class="enhance-result ${isGreatSuccess ? 'great-success' : ''}">
                <div class="result-icon">${isGreatSuccess ? '🌟' : '⬆️'}</div>
                <h2 class="result-title">${isGreatSuccess ? 'GREAT SUCCESS!' : 'Enhancement Complete!'}</h2>
                <div class="result-details">
                    <div class="result-exp">
                        <span class="label">EXP Gained:</span>
                        <span class="value">+${Utils.formatNumber(expGained)}</span>
                    </div>
                    ${levelsGained > 0 ? `
                        <div class="result-levels">
                            <span class="label">Levels Gained:</span>
                            <span class="value">+${levelsGained}</span>
                        </div>
                    ` : ''}
                </div>
                <button class="btn btn-primary btn-block" id="btn-result-ok">Continue</button>
            </div>
        `;
        
        const resultModal = UI.showModal(content, { showClose: false });
        
        resultModal.querySelector('#btn-result-ok').addEventListener('click', () => {
            UI.hideModal(resultModal);
        });
    }

    /**
     * Add enhance-specific styles
     */
    function addEnhanceStyles() {
        if (document.getElementById('enhance-styles')) return;
        
        const style = document.createElement('style');
        style.id = 'enhance-styles';
        style.textContent = `
            .enhance-modal .modal-container {
                width: 95%;
                max-width: 420px;
                max-height: 90vh;
                overflow: hidden;
            }
            .enhance-modal .modal-content {
                padding: 0;
                overflow: hidden;
            }
            .enhance-container {
                display: flex;
                flex-direction: column;
                height: 100%;
                max-height: 85vh;
                overflow: hidden;
            }
            .enhance-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px 16px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border-bottom: 2px solid #6b3fa0;
            }
            .enhance-header h2 {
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
            .enhance-main-section {
                padding: 16px;
                background: rgba(0,0,0,0.2);
            }
            .enhance-target-area {
                margin-bottom: 12px;
            }
            .enhance-target-card {
                display: flex;
                gap: 12px;
                padding: 12px;
                background: linear-gradient(180deg, #2d1b4e 0%, #1a0a2e 100%);
                border: 2px solid;
                border-radius: 12px;
                position: relative;
            }
            .target-portrait {
                font-size: 48px;
                width: 64px;
                height: 64px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: rgba(0,0,0,0.3);
                border-radius: 8px;
            }
            .target-info {
                flex: 1;
            }
            .target-stars {
                font-size: 12px;
                margin-bottom: 2px;
            }
            .target-name {
                font-size: 14px;
                font-weight: bold;
                margin-bottom: 2px;
            }
            .target-level {
                font-size: 12px;
                color: #a0a0a0;
                margin-bottom: 6px;
            }
            .target-exp-bar {
                height: 16px;
                background: rgba(0,0,0,0.5);
                border-radius: 8px;
                position: relative;
                overflow: hidden;
                margin-bottom: 6px;
            }
            .target-exp-fill {
                height: 100%;
                background: linear-gradient(90deg, #8b5cf6 0%, #a78bfa 100%);
                border-radius: 8px;
            }
            .target-exp-text {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                font-size: 10px;
                font-weight: bold;
                color: #fff;
                text-shadow: 0 1px 2px rgba(0,0,0,0.8);
            }
            .target-stats {
                display: flex;
                gap: 12px;
                font-size: 12px;
            }
            .stat-atk { color: #f87171; }
            .stat-def { color: #60a5fa; }
            .target-change-btn {
                position: absolute;
                top: 8px;
                right: 8px;
                padding: 4px 10px;
                background: rgba(255,255,255,0.1);
                border: 1px solid #5d3b8e;
                border-radius: 4px;
                color: #a0a0a0;
                font-size: 10px;
                cursor: pointer;
            }
            .enhance-target-empty {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 24px;
                background: rgba(0,0,0,0.3);
                border: 2px dashed #5d3b8e;
                border-radius: 12px;
                color: #606080;
            }
            .empty-icon {
                font-size: 32px;
                margin-bottom: 8px;
            }
            .empty-text {
                font-size: 13px;
            }
            .enhance-arrow {
                text-align: center;
                font-size: 24px;
                padding: 8px;
            }
            .materials-title {
                font-size: 12px;
                color: #a0a0a0;
                margin-bottom: 8px;
            }
            .materials-slots {
                display: flex;
                gap: 8px;
                justify-content: center;
            }
            .material-slot {
                width: 56px;
                height: 72px;
                border: 2px solid #5d3b8e;
                border-radius: 8px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                background: rgba(45, 27, 78, 0.4);
                position: relative;
            }
            .material-slot.empty {
                border-style: dashed;
            }
            .material-slot.filled {
                border-style: solid;
            }
            .material-portrait {
                font-size: 24px;
            }
            .material-exp {
                font-size: 9px;
                color: #4ade80;
                font-weight: bold;
            }
            .material-remove {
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
            .slot-plus {
                font-size: 20px;
                color: #5d3b8e;
            }
            .enhance-preview {
                padding: 12px 16px;
                background: rgba(0,0,0,0.2);
                border-top: 1px solid rgba(107, 63, 160, 0.3);
                border-bottom: 1px solid rgba(107, 63, 160, 0.3);
            }
            .preview-empty {
                text-align: center;
                color: #606080;
                font-size: 12px;
                padding: 8px;
            }
            .preview-title {
                font-size: 12px;
                color: #ffd700;
                margin-bottom: 8px;
            }
            .preview-stats {
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            .preview-stat {
                display: flex;
                justify-content: space-between;
                font-size: 12px;
            }
            .preview-label {
                color: #a0a0a0;
            }
            .preview-value {
                color: #fff;
            }
            .change-positive {
                color: #4ade80;
                margin-left: 6px;
            }
            .preview-exp {
                text-align: center;
                margin-top: 8px;
                font-size: 13px;
                color: #a0a0a0;
            }
            .exp-value {
                color: #8b5cf6;
                font-weight: bold;
            }
            .enhance-cost {
                padding: 8px 16px;
                background: rgba(0,0,0,0.2);
            }
            .cost-content {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
                font-size: 14px;
            }
            .cost-content.cannot-afford {
                color: #ef4444;
            }
            .cost-label {
                color: #a0a0a0;
            }
            .cost-value {
                font-weight: bold;
                color: #fbbf24;
            }
            .cost-warning {
                color: #ef4444;
                font-size: 11px;
                margin-left: 8px;
            }
            .enhance-actions {
                display: flex;
                gap: 8px;
                padding: 12px 16px;
                background: rgba(0,0,0,0.2);
            }
            .enhance-actions .btn {
                flex: 1;
            }
            .enhance-cards-section {
                flex: 1;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }
            .enhance-cards-header {
                padding: 10px 16px;
                font-size: 13px;
                font-weight: bold;
                color: #ffd700;
                background: rgba(0,0,0,0.3);
            }
            .enhance-cards-list {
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
            }
            .empty-hint {
                font-size: 11px;
                color: #404060;
                margin-top: 4px;
            }
            .enhance-card-item {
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
            .enhance-card-item:active {
                transform: scale(0.98);
            }
            .enhance-card-item.is-target {
                background: linear-gradient(180deg, #1b4a2e 0%, #0a2e1a 100%);
                border-color: #22c55e !important;
            }
            .enhance-card-item.is-material {
                background: linear-gradient(180deg, #4a1b4a 0%, #2e0a2e 100%);
                border-color: #8b5cf6 !important;
            }
            .enhance-card-item.is-locked,
            .enhance-card-item.is-in-deck {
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
            .card-status {
                font-size: 10px;
                padding: 4px 8px;
                border-radius: 4px;
                font-weight: bold;
            }
            .card-status.is-target {
                background: #22c55e;
                color: #fff;
            }
            .card-status.is-material {
                background: #8b5cf6;
                color: #fff;
            }
            .card-status.is-locked,
            .card-status.is-in-deck {
                background: rgba(255,255,255,0.1);
                color: #a0a0a0;
            }
            .enhance-result {
                padding: 24px;
                text-align: center;
            }
            .enhance-result.great-success {
                background: linear-gradient(180deg, rgba(255, 215, 0, 0.1) 0%, transparent 100%);
            }
            .result-icon {
                font-size: 64px;
                margin-bottom: 16px;
            }
            .result-title {
                font-size: 20px;
                font-weight: bold;
                color: #4ade80;
                margin-bottom: 16px;
            }
            .enhance-result.great-success .result-title {
                color: #ffd700;
                text-shadow: 0 0 20px rgba(255, 215, 0, 0.5);
            }
            .result-details {
                display: flex;
                flex-direction: column;
                gap: 8px;
                margin-bottom: 20px;
            }
            .result-exp,
            .result-levels {
                display: flex;
                justify-content: center;
                gap: 8px;
                font-size: 16px;
            }
            .result-exp .label,
            .result-levels .label {
                color: #a0a0a0;
            }
            .result-exp .value {
                color: #8b5cf6;
                font-weight: bold;
            }
            .result-levels .value {
                color: #ffd700;
                font-weight: bold;
            }
        `;
        document.head.appendChild(style);
    }

    // Public API
    return {
        init,
        openWithCard,
        showEnhanceModal
    };
})();
