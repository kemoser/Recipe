// Pantry page functionality
// Pantry inventory management

// ===== COMMON FOOD INGREDIENTS =====
const FOOD_INGREDIENTS = [
    'chicken', 'beef', 'pork', 'salmon', 'tuna', 'shrimp', 'eggs', 'bacon',
    'milk', 'butter', 'cheese', 'yogurt', 'cream', 'sour cream',
    'rice', 'pasta', 'bread', 'flour', 'oats', 'quinoa', 'couscous',
    'tomatoes', 'tomato sauce', 'tomato paste', 'onions', 'garlic', 'potatoes', 'carrots', 'celery', 'peppers', 'broccoli', 'spinach', 'lettuce', 'cucumber', 'mushrooms', 'zucchini',
    'apples', 'bananas', 'oranges', 'lemons', 'limes', 'berries', 'strawberries', 'blueberries',
    'olive oil', 'vegetable oil', 'coconut oil', 'vinegar', 'balsamic vinegar',
    'salt', 'pepper', 'black pepper', 'paprika', 'cumin', 'oregano', 'basil', 'thyme', 'rosemary', 'cinnamon', 'garlic powder', 'onion powder', 'chili powder', 'cayenne pepper',
    'sugar', 'brown sugar', 'honey', 'maple syrup',
    'soy sauce', 'worcestershire sauce', 'hot sauce', 'ketchup', 'mustard', 'mayonnaise',
    'chicken broth', 'beef broth', 'vegetable broth',
    'beans', 'black beans', 'kidney beans', 'chickpeas', 'lentils',
    'nuts', 'almonds', 'walnuts', 'peanuts', 'cashews',
    'chocolate', 'cocoa powder', 'vanilla extract',
    'parmesan', 'mozzarella', 'cheddar', 'feta',
    'avocado', 'corn', 'peas', 'green beans', 'cauliflower', 'eggplant',
    'ginger', 'turmeric', 'coriander', 'curry powder',
    'coconut milk', 'heavy cream', 'condensed milk',
    'wine', 'white wine', 'red wine', 'beer'
].sort();

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    initPantry();
    renderPantry();
    updatePantryStats();
    initPantryActions();
});

function initPantryActions() {
    const clearBtn = document.getElementById('clearPantryBtn');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            if (state.pantry.length === 0) {
                showNotification('Pantry is already empty', 'info');
                return;
            }
            
            if (confirm('Are you sure you want to clear all pantry items?')) {
                state.pantry = [];
                saveToStorage();
                renderPantry();
                updatePantryStats();
                showNotification('Pantry cleared', 'success');
            }
        });
    }
}

// ===== PANTRY FUNCTIONALITY =====
function initPantry() {
    const addButton = document.getElementById('addIngredientButton');
    const input = document.getElementById('ingredientInput');
    const suggestionsDiv = document.getElementById('ingredientSuggestions');
    
    if (addButton) {
        addButton.addEventListener('click', addPantryItem);
    }
    
    if (input) {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                if (suggestionsDiv && suggestionsDiv.children.length > 0) {
                    // If suggestions are visible, select first one
                    const firstSuggestion = suggestionsDiv.querySelector('.suggestion-item');
                    if (firstSuggestion) {
                        input.value = firstSuggestion.textContent;
                        suggestionsDiv.style.display = 'none';
                    } else {
                        addPantryItem();
                    }
                } else {
                    addPantryItem();
                }
            }
        });
        
        // Add autocomplete functionality
        input.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase().trim();
            
            if (!query || query.length < 2) {
                if (suggestionsDiv) suggestionsDiv.style.display = 'none';
                return;
            }
            
            const matches = FOOD_INGREDIENTS.filter(ingredient => 
                ingredient.toLowerCase().includes(query)
            ).slice(0, 8);
            
            if (matches.length > 0 && suggestionsDiv) {
                suggestionsDiv.innerHTML = matches.map(ingredient => 
                    `<div class="suggestion-item" data-value="${ingredient}">${ingredient}</div>`
                ).join('');
                suggestionsDiv.style.display = 'block';
                
                // Add click handlers to suggestions
                suggestionsDiv.querySelectorAll('.suggestion-item').forEach(item => {
                    item.addEventListener('click', () => {
                        input.value = item.dataset.value;
                        suggestionsDiv.style.display = 'none';
                        input.focus();
                    });
                });
            } else if (suggestionsDiv) {
                suggestionsDiv.style.display = 'none';
            }
        });
        
        // Hide suggestions when clicking outside
        document.addEventListener('click', (e) => {
            if (suggestionsDiv && !input.contains(e.target) && !suggestionsDiv.contains(e.target)) {
                suggestionsDiv.style.display = 'none';
            }
        });
    }
}

function addPantryItem() {
    const input = document.getElementById('ingredientInput');
    const quantityInput = document.getElementById('quantityInput');
    const unitSelect = document.getElementById('unitSelect');
    const suggestionsDiv = document.getElementById('ingredientSuggestions');
    
    const name = input.value.trim();
    const quantity = parseFloat(quantityInput.value) || 1;
    const unit = unitSelect.value;
    
    if (!name) {
        showNotification('Please enter an ingredient name', 'warning');
        return;
    }
    
    // Check if item already exists
    const existingIndex = state.pantry.findIndex(item => 
        item.name.toLowerCase() === name.toLowerCase()
    );
    
    if (existingIndex !== -1) {
        // Update quantity if item exists
        state.pantry[existingIndex].quantity += quantity;
        state.pantry[existingIndex].unit = unit;
        state.pantry[existingIndex].addedDate = new Date().toISOString();
        showNotification(`Updated ${name} quantity`, 'success');
    } else {
        state.pantry.push({
            id: Date.now(),
            name: name,
            quantity: quantity,
            unit: unit,
            addedDate: new Date().toISOString()
        });
        showNotification(`Added ${name} to pantry`, 'success');
    }
    
    saveToStorage();
    renderPantry();
    updatePantryStats();
    
    input.value = '';
    quantityInput.value = '1';
    if (suggestionsDiv) suggestionsDiv.style.display = 'none';
}

function removePantryItem(id) {
    state.pantry = state.pantry.filter(item => item.id !== id);
    saveToStorage();
    renderPantry();
    updatePantryStats();
    showNotification('Item removed from pantry', 'success');
}

function renderPantry() {
    const pantryDiv = document.getElementById('pantryItems');
    if (!pantryDiv) return;
    
    if (state.pantry.length === 0) {
        pantryDiv.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-muted);">
                <p style="font-size: 1.1rem;">Your pantry is empty. Add ingredients to get started!</p>
            </div>
        `;
        return;
    }
    
    pantryDiv.innerHTML = state.pantry.map(item => `
        <div class="pantry-item">
            <div class="pantry-item-info">
                <div class="pantry-item-name">${item.name}</div>
                <div class="pantry-item-quantity">${item.quantity || 1} ${item.unit || 'unit'}</div>
                <div class="pantry-item-date">Added ${new Date(item.addedDate).toLocaleDateString()}</div>
            </div>
            <button class="btn-remove" onclick="removePantryItem(${item.id})" aria-label="Remove ${item.name} from pantry">
                ✕
            </button>
        </div>
    `).join('');
}

function updatePantryStats() {
    const totalIngredientsEl = document.getElementById('totalIngredients');
    const recipesAvailableEl = document.getElementById('recipesAvailable');
    const lastUpdatedEl = document.getElementById('lastUpdated');
    const findRecipesBtn = document.getElementById('findRecipesBtn');
    
    if (totalIngredientsEl) {
        totalIngredientsEl.textContent = state.pantry.length;
    }
    
    if (recipesAvailableEl) {
        // Estimate based on pantry size
        const estimate = state.pantry.length > 0 ? state.pantry.length * 8 : 0;
        recipesAvailableEl.textContent = state.pantry.length > 0 ? `~${estimate}` : '0';
    }
    
    if (lastUpdatedEl && state.pantry.length > 0) {
        const mostRecent = state.pantry.reduce((latest, item) => {
            const itemDate = new Date(item.addedDate);
            return itemDate > latest ? itemDate : latest;
        }, new Date(0));
        
        lastUpdatedEl.textContent = mostRecent.toLocaleDateString();
    } else if (lastUpdatedEl) {
        lastUpdatedEl.textContent = 'Never';
    }
    
    // Update button state
    if (findRecipesBtn) {
        if (state.pantry.length === 0) {
            findRecipesBtn.classList.add('btn-disabled');
            findRecipesBtn.style.pointerEvents = 'none';
            findRecipesBtn.style.opacity = '0.5';
        } else {
            findRecipesBtn.classList.remove('btn-disabled');
            findRecipesBtn.style.pointerEvents = 'auto';
            findRecipesBtn.style.opacity = '1';
        }
    }
}
