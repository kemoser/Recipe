// Recipe Finder Pro - Core functionality shared across all pages
// Storage, API config, utilities, and modals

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
    customRecipes: [],
    recipeRatings: {},
    searchCache: {}
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    console.log('Recipe Finder Pro loaded!');
    loadFromStorage();
    initModals();
    checkAPIKey();
});

function checkAPIKey() {
    if (API_CONFIG.spoonacular.key === 'YOUR_SPOONACULAR_API_KEY') {
        showNotification('Add your Spoonacular API key in app-core.js for full functionality. Using free MealDB API for now.', 'info', 8000);
    }
}

// ===== STORAGE MANAGEMENT =====
function loadFromStorage() {
    try {
        const savedPantry = localStorage.getItem('pantry');
        const savedMealPlan = localStorage.getItem('mealPlan');
        const savedCustomRecipes = localStorage.getItem('customRecipes');
        const savedRatings = localStorage.getItem('recipeRatings');
        
        if (savedPantry) {
            state.pantry = JSON.parse(savedPantry);
        }
        
        if (savedRatings) {
            state.recipeRatings = JSON.parse(savedRatings);
        }
        
        if (savedMealPlan) {
            state.mealPlan = JSON.parse(savedMealPlan);
        }
        
        if (savedCustomRecipes) {
            state.customRecipes = JSON.parse(savedCustomRecipes);
        }
    } catch (error) {
        console.error('Error loading from storage:', error);
    }
}

function saveToStorage() {
    try {
        localStorage.setItem('pantry', JSON.stringify(state.pantry));
        localStorage.setItem('mealPlan', JSON.stringify(state.mealPlan));
        localStorage.setItem('customRecipes', JSON.stringify(state.customRecipes));
        localStorage.setItem('recipeRatings', JSON.stringify(state.recipeRatings));
    } catch (error) {
        console.error('Error saving to storage:', error);
    }
}

// ===== RECIPE RATING FUNCTIONS =====
function rateRecipe(recipeId, rating) {
    state.recipeRatings[recipeId] = {
        rating: rating,
        ratedAt: new Date().toISOString()
    };
    saveToStorage();
    showNotification(`Rated ${rating} star${rating !== 1 ? 's' : ''}!`, 'success');
    
    // Update any visible rating displays
    updateRatingDisplays(recipeId, rating);
}

function getRecipeRating(recipeId) {
    return state.recipeRatings[recipeId]?.rating || 0;
}

function updateRatingDisplays(recipeId, rating) {
    // Update star displays for this recipe
    document.querySelectorAll(`[data-rating-id="${recipeId}"]`).forEach(container => {
        const stars = container.querySelectorAll('.rating-star');
        stars.forEach((star, index) => {
            star.classList.toggle('filled', index < rating);
        });
    });
}

function generateRatingStars(recipeId, interactive = true) {
    const currentRating = getRecipeRating(recipeId);
    const stars = [];
    
    for (let i = 1; i <= 5; i++) {
        const filled = i <= currentRating ? 'filled' : '';
        if (interactive) {
            stars.push(`<span class="rating-star ${filled}" data-rating="${i}" onclick="rateRecipe('${recipeId}', ${i}); event.stopPropagation();" title="Rate ${i} star${i !== 1 ? 's' : ''}">★</span>`);
        } else {
            stars.push(`<span class="rating-star ${filled}">★</span>`);
        }
    }
    
    return `<div class="rating-container" data-rating-id="${recipeId}">${stars.join('')}</div>`;
}

function generateRatingDisplay(recipeId) {
    const currentRating = getRecipeRating(recipeId);
    if (currentRating === 0) return '';
    
    const stars = [];
    for (let i = 1; i <= 5; i++) {
        stars.push(`<span class="rating-star-small ${i <= currentRating ? 'filled' : ''}">★</span>`);
    }
    return `<div class="rating-display">${stars.join('')}</div>`;
}

// ===== RECIPE AGGREGATOR CLASS =====
class RecipeAggregator {
    async searchRecipes(query, filters = {}) {
        const results = [];
        
        // Search Spoonacular if API key is configured
        if (API_CONFIG.spoonacular.key !== 'YOUR_SPOONACULAR_API_KEY') {
            try {
                const spoonacularResults = await this.searchSpoonacular(query, filters);
                results.push(...spoonacularResults);
            } catch (error) {
                console.error('Spoonacular API error:', error);
            }
        }
        
        // Always search TheMealDB (free API)
        try {
            const mealDBResults = await this.searchMealDB(query, filters);
            results.push(...mealDBResults);
        } catch (error) {
            console.error('MealDB API error:', error);
        }
        
        return results;
    }
    
    async searchSpoonacular(query, filters) {
        const params = new URLSearchParams({
            apiKey: API_CONFIG.spoonacular.key,
            query: query,
            number: 12,
            addRecipeInformation: true
        });
        
        if (filters.diet) params.append('diet', filters.diet);
        if (filters.cuisine) params.append('cuisine', filters.cuisine);
        if (filters.maxReadyTime) params.append('maxReadyTime', filters.maxReadyTime);
        
        const response = await fetch(`${API_CONFIG.spoonacular.baseUrl}/recipes/complexSearch?${params}`);
        const data = await response.json();
        
        return (data.results || []).map(recipe => this.normalizeSpoonacularRecipe(recipe));
    }
    
    async searchMealDB(query, filters = {}) {
        let allMeals = [];
        
        // Map cuisine names to TheMealDB area names
        const cuisineToAreaMap = {
            'italian': 'Italian',
            'mexican': 'Mexican',
            'chinese': 'Chinese',
            'indian': 'Indian',
            'thai': 'Thai',
            'japanese': 'Japanese',
            'mediterranean': 'Greek',
            'american': 'American',
            'french': 'French',
            'british': 'British',
            'canadian': 'Canadian',
            'vietnamese': 'Vietnamese',
            'moroccan': 'Moroccan',
            'spanish': 'Spanish'
        };
        
        // If cuisine filter is set, search by area first
        if (filters.cuisine && cuisineToAreaMap[filters.cuisine.toLowerCase()]) {
            const area = cuisineToAreaMap[filters.cuisine.toLowerCase()];
            try {
                const response = await fetch(`${API_CONFIG.mealdb.baseUrl}/filter.php?a=${area}`);
                const data = await response.json();
                if (data.meals) {
                    // Get details for each meal (filter endpoint only returns basic info)
                    const detailedMeals = await Promise.all(
                        (data.meals || []).slice(0, 15).map(async (meal) => {
                            const detailResponse = await fetch(`${API_CONFIG.mealdb.baseUrl}/lookup.php?i=${meal.idMeal}`);
                            const detailData = await detailResponse.json();
                            return detailData.meals ? detailData.meals[0] : null;
                        })
                    );
                    allMeals.push(...detailedMeals.filter(m => m !== null));
                }
            } catch (error) {
                console.error('MealDB area search error:', error);
            }
        }
        
        // Search by name if no cuisine filter or as supplementary search
        if (!filters.cuisine || allMeals.length < 5) {
            try {
                const response = await fetch(`${API_CONFIG.mealdb.baseUrl}/search.php?s=${query}`);
                const data = await response.json();
                if (data.meals) {
                    // If cuisine filter is set, filter results by area
                    if (filters.cuisine && cuisineToAreaMap[filters.cuisine.toLowerCase()]) {
                        const targetArea = cuisineToAreaMap[filters.cuisine.toLowerCase()];
                        const filteredMeals = data.meals.filter(m => m.strArea === targetArea);
                        allMeals.push(...filteredMeals);
                    } else {
                        allMeals.push(...data.meals);
                    }
                }
            } catch (error) {
                console.error('MealDB name search error:', error);
            }
        }
        
        // Search by category if query matches common meal types
        const categoryMap = {
            'breakfast': 'Breakfast',
            'lunch': 'Chicken',
            'dinner': 'Beef',
            'snack': 'Dessert'
        };
        
        if (categoryMap[query.toLowerCase()]) {
            try {
                const category = categoryMap[query.toLowerCase()];
                const response = await fetch(`${API_CONFIG.mealdb.baseUrl}/filter.php?c=${category}`);
                const data = await response.json();
                if (data.meals) {
                    // Get details for each meal (filter endpoint only returns basic info)
                    const detailedMeals = await Promise.all(
                        (data.meals || []).slice(0, 10).map(async (meal) => {
                            const detailResponse = await fetch(`${API_CONFIG.mealdb.baseUrl}/lookup.php?i=${meal.idMeal}`);
                            const detailData = await detailResponse.json();
                            return detailData.meals ? detailData.meals[0] : null;
                        })
                    );
                    
                    // Filter by cuisine/area if specified
                    let mealsToAdd = detailedMeals.filter(m => m !== null);
                    if (filters.cuisine && cuisineToAreaMap[filters.cuisine.toLowerCase()]) {
                        const targetArea = cuisineToAreaMap[filters.cuisine.toLowerCase()];
                        mealsToAdd = mealsToAdd.filter(m => m.strArea === targetArea);
                    }
                    allMeals.push(...mealsToAdd);
                }
            } catch (error) {
                console.error('MealDB category search error:', error);
            }
        }
        
        // Remove duplicates based on idMeal
        const uniqueMeals = Array.from(
            new Map(allMeals.map(m => [m.idMeal, m])).values()
        );
        
        console.log(`MealDB: Found ${uniqueMeals.length} recipes${filters.cuisine ? ` for ${filters.cuisine}` : ''}`);
        
        return uniqueMeals.map(recipe => this.normalizeMealDBRecipe(recipe));
    }
    
    normalizeSpoonacularRecipe(recipe) {
        // Extract ingredient names if available
        const ingredients = (recipe.extendedIngredients || [])
            .map(ing => (ing.name || ing.original || '').toLowerCase())
            .filter(name => name);
        
        return {
            id: `spoon-${recipe.id}`,
            title: recipe.title,
            image: recipe.image,
            readyInMinutes: recipe.readyInMinutes,
            servings: recipe.servings,
            sourceUrl: recipe.sourceUrl,
            vegetarian: recipe.vegetarian,
            vegan: recipe.vegan,
            glutenFree: recipe.glutenFree,
            source: 'spoonacular',
            ingredients: ingredients
        };
    }
    
    normalizeMealDBRecipe(recipe) {
        // Extract ingredients from strIngredient1-20
        const ingredients = [];
        for (let i = 1; i <= 20; i++) {
            const ingredient = recipe[`strIngredient${i}`];
            if (ingredient && ingredient.trim()) {
                ingredients.push(ingredient.trim().toLowerCase());
            }
        }
        
        return {
            id: `meal-${recipe.idMeal}`,
            title: recipe.strMeal,
            image: recipe.strMealThumb,
            category: recipe.strCategory,
            area: recipe.strArea,
            instructions: recipe.strInstructions,
            videoUrl: recipe.strYoutube,
            source: 'themealdb',
            ingredients: ingredients
        };
    }
    
    async getRecipeDetails(recipeId) {
        if (recipeId.startsWith('spoon-')) {
            const id = recipeId.replace('spoon-', '');
            return await this.getSpoonacularDetails(id);
        } else if (recipeId.startsWith('meal-')) {
            const id = recipeId.replace('meal-', '');
            return await this.getMealDBDetails(id);
        }
    }
    
    async getSpoonacularDetails(id) {
        const response = await fetch(`${API_CONFIG.spoonacular.baseUrl}/recipes/${id}/information?apiKey=${API_CONFIG.spoonacular.key}`);
        return await response.json();
    }
    
    async getMealDBDetails(id) {
        const response = await fetch(`${API_CONFIG.mealdb.baseUrl}/lookup.php?i=${id}`);
        const data = await response.json();
        return data.meals ? data.meals[0] : null;
    }
}

const recipeAggregator = new RecipeAggregator();

// ===== MODAL MANAGEMENT =====
function initModals() {
    // Close buttons
    const closeButtons = document.querySelectorAll('.modal .close');
    closeButtons.forEach(button => {
        button.addEventListener('click', () => {
            const modalId = button.getAttribute('data-modal');
            closeModal(modalId);
        });
    });
    
    // Click outside modal to close
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

// ===== NOTIFICATION SYSTEM =====
function showNotification(message, type = 'info', duration = 3000) {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(n => n.remove());
    
    // Create new notification
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Trigger animation
    setTimeout(() => notification.classList.add('show'), 10);
    
    // Remove after duration
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, duration);
}
