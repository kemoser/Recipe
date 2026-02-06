// Recipe Finder Pro - Complete Meal Planning Solution
// Multi-API aggregation, Pantry tracking, Meal planning, Shopping lists

// ===== CONFIGURATION =====
const API_CONFIG = {
    spoonacular: {
        key: 'YOUR_SPOONACULAR_API_KEY', // Get from https://spoonacular.com/food-api/console
        baseUrl: 'https://api.spoonacular.com'
    },
    mealdb: {
        baseUrl: 'https://www.themealdb.com/api/json/v1/1'
    }
};

// ===== STATE MANAGEMENT =====
const state = {
    currentRecipes: [],
    pantry: [],
    mealPlan: [],
    shoppingList: [],
    searchCache: {}
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    console.log('Recipe Finder Pro loaded!');
    
    // Initialize all features
    initNavigation();
    initSearch();
    initPantry();
    initMealPlanner();
    initModals();
    initCTAButton();
    
    // Load saved data
    loadFromStorage();
    checkAPIKey();
});

function checkAPIKey() {
    if (API_CONFIG.spoonacular.key === 'YOUR_SPOONACULAR_API_KEY') {
        showNotification('Add your Spoonacular API key in app.js for full functionality. Using free MealDB API for now.', 'info', 8000);
    }
}

// ===== STORAGE MANAGEMENT =====
function loadFromStorage() {
    try {
        const savedPantry = localStorage.getItem('pantry');
        const savedMealPlan = localStorage.getItem('mealPlan');
        
        if (savedPantry) {
            state.pantry = JSON.parse(savedPantry);
            renderPantry();
            updatePantryStats();
        }
        
        if (savedMealPlan) {
            state.mealPlan = JSON.parse(savedMealPlan);
            renderMealPlan();
        }
    } catch (error) {
        console.error('Error loading from storage:', error);
    }
}

function saveToStorage() {
    try {
        localStorage.setItem('pantry', JSON.stringify(state.pantry));
        localStorage.setItem('mealPlan', JSON.stringify(state.mealPlan));
    } catch (error) {
        console.error('Error saving to storage:', error);
    }
}

// ===== NAVIGATION =====
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-links a');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

function initCTAButton() {
    const ctaButton = document.getElementById('ctaButton');
    if (ctaButton) {
        ctaButton.addEventListener('click', () => {
            document.getElementById('search').scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        });
    }
}

// ===== MULTI-API RECIPE SERVICE =====
class RecipeAggregator {
    constructor() {
        this.sources = ['spoonacular', 'mealdb'];
    }
    
    async searchRecipes(query, options = {}) {
        const results = [];
        
        // Try Spoonacular first if API key is configured
        if (API_CONFIG.spoonacular.key !== 'YOUR_SPOONACULAR_API_KEY') {
            try {
                const spoonacularResults = await this.searchSpoonacular(query, options);
                results.push(...spoonacularResults);
            } catch (error) {
                console.warn('Spoonacular API error:', error);
            }
        }
        
        // Also get from TheMealDB (free, no API key needed)
        try {
            const mealdbResults = await this.searchMealDB(query, options);
            results.push(...mealdbResults);
        } catch (error) {
            console.warn('MealDB API error:', error);
        }
        
        return this.deduplicateRecipes(results);
    }
    
    async searchSpoonacular(query, options) {
        const params = new URLSearchParams({
            apiKey: API_CONFIG.spoonacular.key,
            query: query,
            number: options.limit || 6,
            addRecipeInformation: true,
            fillIngredients: true
        });
        
        if (options.diet) params.append('diet', options.diet);
        if (options.cuisine) params.append('cuisine', options.cuisine);
        if (options.type) params.append('type', options.type);
        
        const response = await fetch(`${API_CONFIG.spoonacular.baseUrl}/recipes/complexSearch?${params}`);
        if (!response.ok) throw new Error(`Spoonacular API error: ${response.status}`);
        
        const data = await response.json();
        return (data.results || []).map(recipe => this.normalizeSpoonacularRecipe(recipe));
    }
    
    async searchMealDB(query, options) {
        // MealDB has limited search - search by name
        const response = await fetch(`${API_CONFIG.mealdb.baseUrl}/search.php?s=${encodeURIComponent(query)}`);
        if (!response.ok) throw new Error(`MealDB API error: ${response.status}`);
        
        const data = await response.json();
        let meals = data.meals || [];
        
        // Apply filters
        if (options.diet) {
            meals = this.filterMealsByDiet(meals, options.diet);
        }
        
        if (options.cuisine) {
            meals = meals.filter(m => 
                m.strArea && m.strArea.toLowerCase() === options.cuisine.toLowerCase()
            );
        }
        
        return meals.map(meal => this.normalizeMealDBRecipe(meal));
    }
    
    filterMealsByDiet(meals, diet) {
        const dietLower = diet.toLowerCase();
        return meals.filter(meal => {
            const ingredients = this.getMealDBIngredients(meal).join(' ').toLowerCase();
            const title = meal.strMeal.toLowerCase();
            
            if (dietLower === 'vegetarian') {
                return !/(chicken|beef|pork|lamb|fish|seafood|meat)/i.test(ingredients + title);
            }
            if (dietLower === 'vegan') {
                return !/(chicken|beef|pork|lamb|fish|seafood|meat|milk|cheese|egg|butter|cream)/i.test(ingredients + title);
            }
            return true;
        });
    }
    
    getMealDBIngredients(meal) {
        const ingredients = [];
        for (let i = 1; i <= 20; i++) {
            const ingredient = meal[`strIngredient${i}`];
            if (ingredient && ingredient.trim()) {
                ingredients.push(ingredient);
            }
        }
        return ingredients;
    }
    
    normalizeSpoonacularRecipe(recipe) {
        return {
            id: `sp_${recipe.id}`,
            source: 'spoonacular',
            title: recipe.title,
            image: recipe.image || 'https://via.placeholder.com/300x200?text=No+Image',
            readyInMinutes: recipe.readyInMinutes,
            servings: recipe.servings,
            vegetarian: recipe.vegetarian || false,
            vegan: recipe.vegan || false,
            glutenFree: recipe.glutenFree || false,
            dairyFree: recipe.dairyFree || false,
            healthScore: recipe.healthScore,
            sourceUrl: recipe.sourceUrl,
            originalData: recipe
        };
    }
    
    normalizeMealDBRecipe(meal) {
        const ingredients = this.getMealDBIngredients(meal);
        const isVegetarian = !/(chicken|beef|pork|lamb|fish|seafood|meat)/i.test(ingredients.join(' ') + meal.strMeal);
        const isVegan = isVegetarian && !/(milk|cheese|egg|butter|cream)/i.test(ingredients.join(' '));
        
        return {
            id: `mb_${meal.idMeal}`,
            source: 'mealdb',
            title: meal.strMeal,
            image: meal.strMealThumb,
            readyInMinutes: null, // MealDB doesn't provide this
            servings: 4, // Default assumption
            vegetarian: isVegetarian,
            vegan: isVegan,
            glutenFree: false,
            dairyFree: false,
            category: meal.strCategory,
            area: meal.strArea,
            sourceUrl: meal.strSource,
            originalData: meal
        };
    }
    
    deduplicateRecipes(recipes) {
        const seen = new Set();
        return recipes.filter(recipe => {
            const key = recipe.title.toLowerCase().trim();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }
    
    async getRecipeDetails(id) {
        const [source, originalId] = id.split('_');
        
        if (source === 'sp') {
            return await this.getSpoonacularDetails(originalId);
        } else if (source === 'mb') {
            return await this.getMealDBDetails(originalId);
        }
        
        throw new Error('Unknown recipe source');
    }
    
    async getSpoonacularDetails(id) {
        const response = await fetch(
            `${API_CONFIG.spoonacular.baseUrl}/recipes/${id}/information?apiKey=${API_CONFIG.spoonacular.key}`
        );
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        return await response.json();
    }
    
    async getMealDBDetails(id) {
        const response = await fetch(`${API_CONFIG.mealdb.baseUrl}/lookup.php?i=${id}`);
        if (!response.ok) throw new Error(`API Error: ${response.status}`);
        const data = await response.json();
        return data.meals ? data.meals[0] : null;
    }
}

const recipeAggregator = new RecipeAggregator();

// ===== SEARCH FUNCTIONALITY =====
function initSearch() {
    const searchButton = document.getElementById('searchButton');
    const searchInput = document.getElementById('searchInput');
    
    if (searchButton) {
        searchButton.addEventListener('click', performSearch);
    }
    
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') performSearch();
        });
    }
    
    // Load initial recipes
    setTimeout(() => {
        searchRecipes('popular');
    }, 500);
}

async function performSearch() {
    const query = document.getElementById('searchInput').value.trim();
    const diet = document.getElementById('dietFilter').value;
    const cuisine = document.getElementById('cuisineFilter').value;
    const mealType = document.getElementById('mealTypeFilter').value;
    const pantryOnly = document.getElementById('pantryOnlyFilter').checked;
    
    if (!query && !diet && !cuisine && !mealType) {
        showNotification('Please enter a search term or select a filter', 'error');
        return;
    }
    
    await searchRecipes(query || 'popular', { diet, cuisine, type: mealType, pantryOnly });
}

async function searchRecipes(query, options = {}) {
    showLoading(true);
    
    try {
        const recipes = await recipeAggregator.searchRecipes(query, {
            diet: options.diet,
            cuisine: options.cuisine,
            type: options.type,
            limit: 12
        });
        
        // Filter by pantry if requested
        let filteredRecipes = recipes;
        if (options.pantryOnly && state.pantry.length > 0) {
            filteredRecipes = filterRecipesByPantry(recipes);
        }
        
        state.currentRecipes = filteredRecipes;
        displayRecipes(filteredRecipes);
        
        if (filteredRecipes.length > 0) {
            showNotification(`Found ${filteredRecipes.length} recipes!`, 'success');
        } else {
            showNotification('No recipes found. Try different search terms.', 'info');
        }
    } catch (error) {
        console.error('Search error:', error);
        showNotification('Error searching recipes. Please try again.', 'error');
        displaySampleRecipes();
    } finally {
        showLoading(false);
    }
}

function filterRecipesByPantry(recipes) {
    const pantryItems = state.pantry.map(item => item.name.toLowerCase());
    
    return recipes.filter(recipe => {
        // This is a simple match - in production, you'd want more sophisticated matching
        const titleWords = recipe.title.toLowerCase().split(' ');
        return titleWords.some(word => pantryItems.some(item => item.includes(word) || word.includes(item)));
    });
}

function displayRecipes(recipes) {
    const recipeResults = document.getElementById('recipeResults');
    
    if (!recipeResults) return;
    
    if (recipes.length === 0) {
        recipeResults.innerHTML = `
            <div style="text-align: center; padding: 3rem; grid-column: 1/-1;">
                <h3>No recipes found</h3>
                <p>Try adjusting your search terms or filters</p>
            </div>
        `;
        return;
    }
    
    recipeResults.innerHTML = recipes.map(recipe => `
        <div class="recipe-card" onclick="showRecipeDetail('${recipe.id}')">
            <img 
                src="${recipe.image}" 
                alt="${recipe.title}"
                class="recipe-image"
                onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'"
            >
            <div class="recipe-info">
                <h3 class="recipe-title">${recipe.title}</h3>
                <div class="recipe-meta">
                    ${recipe.readyInMinutes ? `<span>⏱️ ${recipe.readyInMinutes} min</span>` : ''}
                    ${recipe.servings ? `<span>🍽️ ${recipe.servings} servings</span>` : ''}
                    <span style="font-size: 0.8rem; color: #999;">${recipe.source === 'spoonacular' ? '🔵 Spoonacular' : '🟢 MealDB'}</span>
                </div>
                <div class="recipe-badges">
                    ${recipe.vegetarian ? '<span class="badge vegetarian">Vegetarian</span>' : ''}
                    ${recipe.vegan ? '<span class="badge vegan">Vegan</span>' : ''}
                    ${recipe.glutenFree ? '<span class="badge gluten-free">Gluten Free</span>' : ''}
                </div>
            </div>
        </div>
    `).join('');
}

function displaySampleRecipes() {
    const sampleRecipes = [
        {
            id: 'sample_1',
            title: 'Classic Spaghetti Carbonara',
            image: 'https://via.placeholder.com/300x200?text=Carbonara',
            readyInMinutes: 30,
            servings: 4,
            vegetarian: false,
            source: 'sample'
        }
    ];
    displayRecipes(sampleRecipes);
}

async function showRecipeDetail(recipeId) {
    showLoading(true);
    
    try {
        const [source] = recipeId.split('_');
        let recipeDetail;
        
        if (source === 'sp') {
            const originalId = recipeId.split('_')[1];
            recipeDetail = await recipeAggregator.getSpoonacularDetails(originalId);
            displaySpoonacularDetail(recipeDetail);
        } else if (source === 'mb') {
            const originalId = recipeId.split('_')[1];
            recipeDetail = await recipeAggregator.getMealDBDetails(originalId);
            displayMealDBDetail(recipeDetail);
        } else {
            showNotification('Recipe details not available', 'error');
        }
    } catch (error) {
        console.error('Error fetching recipe details:', error);
        showNotification('Error loading recipe details', 'error');
    } finally {
        showLoading(false);
    }
}

function displaySpoonacularDetail(recipe) {
    const modal = document.getElementById('recipeModal');
    const recipeDetail = document.getElementById('recipeDetail');
    
    if (!modal || !recipeDetail) return;
    
    recipeDetail.innerHTML = `
        <div class="recipe-detail-header">
            <h2 class="recipe-detail-title">${recipe.title}</h2>
            <img src="${recipe.image}" alt="${recipe.title}" class="recipe-detail-image">
            <div class="recipe-detail-info">
                ${recipe.readyInMinutes ? `<div class="info-item">⏱️ <strong>${recipe.readyInMinutes}</strong> minutes</div>` : ''}
                ${recipe.servings ? `<div class="info-item">🍽️ <strong>${recipe.servings}</strong> servings</div>` : ''}
                ${recipe.healthScore ? `<div class="info-item">💚 Health Score: <strong>${recipe.healthScore}</strong></div>` : ''}
            </div>
            <div class="recipe-badges">
                ${recipe.vegetarian ? '<span class="badge vegetarian">Vegetarian</span>' : ''}
                ${recipe.vegan ? '<span class="badge vegan">Vegan</span>' : ''}
                ${recipe.glutenFree ? '<span class="badge gluten-free">Gluten Free</span>' : ''}
                ${recipe.dairyFree ? '<span class="badge">Dairy Free</span>' : ''}
            </div>
        </div>
        
        ${recipe.summary ? `<div class="recipe-summary">${recipe.summary}</div>` : ''}
        
        ${recipe.extendedIngredients && recipe.extendedIngredients.length > 0 ? `
            <div class="ingredients-section">
                <h3>Ingredients</h3>
                <ul class="ingredients-list">
                    ${recipe.extendedIngredients.map(ing => `<li>${ing.original}</li>`).join('')}
                </ul>
            </div>
        ` : ''}
        
        ${recipe.analyzedInstructions && recipe.analyzedInstructions.length > 0 ? `
            <div class="instructions-section">
                <h3>Instructions</h3>
                <ol class="instructions-list">
                    ${recipe.analyzedInstructions[0].steps.map(step => `<li>${step.step}</li>`).join('')}
                </ol>
            </div>
        ` : ''}
    `;
    
    modal.style.display = 'block';
}

function displayMealDBDetail(meal) {
    const modal = document.getElementById('recipeModal');
    const recipeDetail = document.getElementById('recipeDetail');
    
    if (!modal || !recipeDetail || !meal) return;
    
    // Extract ingredients
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];
        const measure = meal[`strMeasure${i}`];
        if (ingredient && ingredient.trim()) {
            ingredients.push(`${measure} ${ingredient}`.trim());
        }
    }
    
    // Parse instructions
    const instructions = meal.strInstructions.split('\n').filter(line => line.trim());
    
    recipeDetail.innerHTML = `
        <div class="recipe-detail-header">
            <h2 class="recipe-detail-title">${meal.strMeal}</h2>
            <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="recipe-detail-image">
            <div class="recipe-detail-info">
                <div class="info-item">🌍 <strong>${meal.strArea}</strong></div>
                <div class="info-item">🏷️ <strong>${meal.strCategory}</strong></div>
            </div>
        </div>
        
        <div class="ingredients-section">
            <h3>Ingredients</h3>
            <ul class="ingredients-list">
                ${ingredients.map(ing => `<li>${ing}</li>`).join('')}
            </ul>
        </div>
        
        <div class="instructions-section">
            <h3>Instructions</h3>
            <ol class="instructions-list">
                ${instructions.map(step => `<li>${step}</li>`).join('')}
            </ol>
        </div>
        
        ${meal.strYoutube ? `
            <div style="margin-top: 2rem;">
                <a href="${meal.strYoutube}" target="_blank" class="btn btn-primary">📺 Watch Video Tutorial</a>
            </div>
        ` : ''}
    `;
    
    modal.style.display = 'block';
}

function showLoading(show) {
    const loadingIndicator = document.getElementById('loadingIndicator');
    if (loadingIndicator) {
        loadingIndicator.style.display = show ? 'block' : 'none';
    }
}

// ===== PANTRY MANAGEMENT =====
function initPantry() {
    const addButton = document.getElementById('addPantryItem');
    const input = document.getElementById('pantryItemInput');
    
    if (addButton) {
        addButton.addEventListener('click', addPantryItem);
    }
    
    if (input) {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') addPantryItem();
        });
    }
}

function addPantryItem() {
    const input = document.getElementById('pantryItemInput');
    const quantityInput = document.getElementById('pantryQuantity');
    const unitSelect = document.getElementById('pantryUnit');
    
    const name = input.value.trim();
    const quantity = parseInt(quantityInput.value) || 1;
    const unit = unitSelect.value;
    
    if (!name) {
        showNotification('Please enter an ingredient name', 'error');
        return;
    }
    
    // Check if item already exists
    const existingIndex = state.pantry.findIndex(item => 
        item.name.toLowerCase() === name.toLowerCase()
    );
    
    if (existingIndex !== -1) {
        state.pantry[existingIndex].quantity += quantity;
    } else {
        state.pantry.push({
            id: Date.now(),
            name: name,
            quantity: quantity,
            unit: unit,
            addedDate: new Date().toISOString()
        });
    }
    
    saveToStorage();
    renderPantry();
    updatePantryStats();
    
    input.value = '';
    quantityInput.value = '1';
    showNotification(`Added ${name} to pantry`, 'success');
}

function removePantryItem(id) {
    state.pantry = state.pantry.filter(item => item.id !== id);
    saveToStorage();
    renderPantry();
    updatePantryStats();
    showNotification('Item removed from pantry', 'success');
}

function renderPantry() {
    const pantryList = document.getElementById('pantryList');
    if (!pantryList) return;
    
    if (state.pantry.length === 0) {
        pantryList.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 2rem; color: #666;">
                <p>Your pantry is empty. Add ingredients to get started!</p>
            </div>
        `;
        return;
    }
    
    pantryList.innerHTML = state.pantry.map(item => `
        <div class="pantry-item">
            <div class="pantry-item-info">
                <div class="pantry-item-name">${item.name}</div>
                <div class="pantry-item-quantity">${item.quantity} ${item.unit}</div>
            </div>
            <div class="pantry-item-actions">
                <button class="delete-btn" onclick="removePantryItem(${item.id})" title="Remove">🗑️</button>
            </div>
        </div>
    `).join('');
}

function updatePantryStats() {
    const countEl = document.getElementById('pantryCount');
    if (countEl) {
        countEl.textContent = state.pantry.length;
    }
    
    // Update matching recipes count (simplified)
    const matchingEl = document.getElementById('matchingRecipes');
    if (matchingEl && state.currentRecipes.length > 0) {
        const matching = filterRecipesByPantry(state.currentRecipes).length;
        matchingEl.textContent = matching;
    }
}

// ===== MEAL PLANNER =====
function initMealPlanner() {
    const generateBtn = document.getElementById('generateMealPlan');
    const clearBtn = document.getElementById('clearMealPlan');
    const shoppingBtn = document.getElementById('generateShoppingList');
    
    if (generateBtn) {
        generateBtn.addEventListener('click', generateMealPlan);
    }
    
    if (clearBtn) {
        clearBtn.addEventListener('click', clearMealPlan);
    }
    
    if (shoppingBtn) {
        shoppingBtn.addEventListener('click', generateShoppingList);
    }
}

async function generateMealPlan() {
    const calorieTarget = parseInt(document.getElementById('calorieTarget').value) || 2000;
    const duration = parseInt(document.getElementById('planDuration').value) || 7;
    
    showLoading(true);
    showNotification('Generating your personalized meal plan...', 'info', 5000);
    
    try {
        const mealPlan = [];
        const mealTypes = ['breakfast', 'lunch', 'dinner'];
        const caloriesPerMeal = Math.floor(calorieTarget / 3);
        
        for (let day = 1; day <= duration; day++) {
            const dayMeals = [];
            
            for (const mealType of mealTypes) {
                // Search for recipes for each meal type
                const recipes = await recipeAggregator.searchRecipes(mealType, {
                    type: mealType,
                    limit: 3
                });
                
                if (recipes.length > 0) {
                    const recipe = recipes[Math.floor(Math.random() * recipes.length)];
                    dayMeals.push({
                        type: mealType,
                        recipe: recipe,
                        calories: caloriesPerMeal // Simplified
                    });
                }
                
                // Add delay to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, 300));
            }
            
            mealPlan.push({
                day: day,
                date: new Date(Date.now() + day * 24 * 60 * 60 * 1000).toLocaleDateString(),
                meals: dayMeals,
                totalCalories: dayMeals.reduce((sum, meal) => sum + meal.calories, 0)
            });
        }
        
        state.mealPlan = mealPlan;
        saveToStorage();
        renderMealPlan();
        
        showNotification(`Meal plan generated for ${duration} days!`, 'success');
    } catch (error) {
        console.error('Error generating meal plan:', error);
        showNotification('Error generating meal plan. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

function clearMealPlan() {
    if (confirm('Are you sure you want to clear the current meal plan?')) {
        state.mealPlan = [];
        saveToStorage();
        renderMealPlan();
        showNotification('Meal plan cleared', 'success');
    }
}

function renderMealPlan() {
    const container = document.getElementById('mealPlanContainer');
    if (!container) return;
    
    if (state.mealPlan.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 3rem; color: #666;">
                <p>No meal plan yet. Click "Generate Meal Plan" to create one!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = state.mealPlan.map(day => `
        <div class="meal-day">
            <div class="meal-day-header">
                <div class="meal-day-title">Day ${day.day} - ${day.date}</div>
                <div class="meal-day-calories">~${day.totalCalories} cal</div>
            </div>
            <div class="meals-container">
                ${day.meals.map(meal => `
                    <div class="meal-card" onclick="showRecipeDetail('${meal.recipe.id}')">
                        <div class="meal-type">${meal.type}</div>
                        <div class="meal-title">${meal.recipe.title}</div>
                        <div class="meal-info">
                            <span>${meal.recipe.readyInMinutes || '30'} min</span>
                            <span>~${meal.calories} cal</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

// ===== SHOPPING LIST =====
function generateShoppingList() {
    if (state.mealPlan.length === 0) {
        showNotification('Generate a meal plan first!', 'error');
        return;
    }
    
    // Collect all ingredients from meal plan
    const ingredients = {};
    
    state.mealPlan.forEach(day => {
        day.meals.forEach(meal => {
            // For simplicity, we'll use recipe title as ingredient
            // In production, you'd fetch actual ingredients from the API
            const category = meal.type;
            if (!ingredients[category]) {
                ingredients[category] = [];
            }
            ingredients[category].push({
                name: meal.recipe.title,
                quantity: meal.recipe.servings || 1
            });
        });
    });
    
    // Remove items already in pantry
    const pantryNames = state.pantry.map(item => item.name.toLowerCase());
    
    state.shoppingList = ingredients;
    displayShoppingList();
}

function displayShoppingList() {
    const modal = document.getElementById('shoppingListModal');
    const content = document.getElementById('shoppingListItems');
    
    if (!modal || !content) return;
    
    if (Object.keys(state.shoppingList).length === 0) {
        content.innerHTML = '<p>No items in shopping list</p>';
        return;
    }
    
    content.innerHTML = Object.entries(state.shoppingList).map(([category, items]) => `
        <div class="shopping-category">
            <h3>${category.charAt(0).toUpperCase() + category.slice(1)}</h3>
            ${items.map(item => `
                <div class="shopping-item">
                    <span class="shopping-item-name">${item.name}</span>
                    <span class="shopping-item-quantity">${item.quantity}x</span>
                </div>
            `).join('')}
        </div>
    `).join('');
    
    modal.style.display = 'block';
    
    // Setup shopping list actions
    setupShoppingListActions();
}

function setupShoppingListActions() {
    const printBtn = document.getElementById('printShoppingList');
    const copyBtn = document.getElementById('copyShoppingList');
    const emailBtn = document.getElementById('emailShoppingList');
    
    if (printBtn) {
        printBtn.onclick = () => window.print();
    }
    
    if (copyBtn) {
        copyBtn.onclick = () => {
            const text = generateShoppingListText();
            navigator.clipboard.writeText(text).then(() => {
                showNotification('Shopping list copied to clipboard!', 'success');
            });
        };
    }
    
    if (emailBtn) {
        emailBtn.onclick = () => {
            const text = generateShoppingListText();
            const subject = 'My Shopping List';
            window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
        };
    }
}

function generateShoppingListText() {
    let text = '🛒 SHOPPING LIST\n\n';
    
    Object.entries(state.shoppingList).forEach(([category, items]) => {
        text += `${category.toUpperCase()}:\n`;
        items.forEach(item => {
            text += `  • ${item.name} (${item.quantity}x)\n`;
        });
        text += '\n';
    });
    
    return text;
}

// ===== MODAL MANAGEMENT =====
function initModals() {
    const closeButtons = document.querySelectorAll('.close');
    
    closeButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modalId = e.target.getAttribute('data-modal');
            const modal = document.getElementById(modalId);
            if (modal) {
                modal.style.display = 'none';
            }
        });
    });
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
}

// ===== NOTIFICATIONS =====
function showNotification(message, type = 'info', duration = 3000) {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    Object.assign(notification.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '1rem 2rem',
        borderRadius: '5px',
        backgroundColor: type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db',
        color: '#fff',
        fontWeight: '500',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
        zIndex: '10000',
        animation: 'slideIn 0.3s ease-out',
        maxWidth: '400px'
    });
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Navbar shadow on scroll
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        navbar.style.boxShadow = window.scrollY > 100 
            ? '0 4px 12px rgba(0, 0, 0, 0.15)' 
            : '0 2px 10px rgba(0, 0, 0, 0.1)';
    }
});
