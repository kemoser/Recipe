// Search page functionality
// Recipe search, filters, and display

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    initSearch();
    checkPantryMode();
});

function checkPantryMode() {
    const urlParams = new URLSearchParams(window.location.search);
    const pantryModeParam = urlParams.get('pantryMode');
    const pantryModeCheckbox = document.getElementById('pantryMode');
    
    if (pantryModeParam === 'true' && pantryModeCheckbox) {
        pantryModeCheckbox.checked = true;
        
        // Auto-search with pantry ingredients
        if (state.pantry.length > 0) {
            const searchInput = document.getElementById('searchInput');
            if (searchInput) {
                // Use main pantry ingredients as search terms
                const mainIngredients = state.pantry
                    .slice(0, 3)
                    .map(item => item.name)
                    .join(', ');
                searchInput.value = mainIngredients;
                setTimeout(() => searchByPantryIngredients(), 500);
            }
        } else {
            showNotification('Add ingredients to your pantry to find recipes', 'info', 4000);
        }
    }
}

// Search using multiple pantry ingredients to find more recipes
async function searchByPantryIngredients() {
    const pantryMode = document.getElementById('pantryMode');
    const resultsDiv = document.getElementById('results');
    const loadingDiv = document.getElementById('loading');
    
    if (state.pantry.length === 0) {
        showNotification('Add ingredients to your pantry first', 'warning');
        return;
    }
    
    loadingDiv.style.display = 'flex';
    resultsDiv.innerHTML = '';
    
    try {
        // Search by each main ingredient to build a larger pool
        const mainIngredients = state.pantry.slice(0, 5).map(item => item.name.toLowerCase());
        let allRecipes = [];
        
        // Search MealDB by ingredient
        for (const ingredient of mainIngredients) {
            try {
                const response = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${encodeURIComponent(ingredient)}`);
                const data = await response.json();
                if (data.meals) {
                    // Get full details for each meal
                    const detailedMeals = await Promise.all(
                        data.meals.slice(0, 8).map(async (meal) => {
                            const detailResponse = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${meal.idMeal}`);
                            const detailData = await detailResponse.json();
                            return detailData.meals ? detailData.meals[0] : null;
                        })
                    );
                    allRecipes.push(...detailedMeals.filter(m => m !== null));
                }
            } catch (e) {
                console.error(`Error searching for ${ingredient}:`, e);
            }
        }
        
        // Also search by name for variety
        const response = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${mainIngredients[0]}`);
        const data = await response.json();
        if (data.meals) {
            allRecipes.push(...data.meals);
        }
        
        // Remove duplicates
        const uniqueMeals = Array.from(
            new Map(allRecipes.map(m => [m.idMeal, m])).values()
        );
        
        // Normalize recipes
        let recipes = uniqueMeals.map(meal => ({
            id: `meal-${meal.idMeal}`,
            title: meal.strMeal,
            image: meal.strMealThumb,
            category: meal.strCategory,
            area: meal.strArea,
            instructions: meal.strInstructions,
            source: 'themealdb',
            ingredients: extractMealDBIngredients(meal)
        }));
        
        // Add custom recipes
        if (state.customRecipes && state.customRecipes.length > 0) {
            recipes = [...state.customRecipes, ...recipes];
        }
        
        // Filter by pantry
        if (pantryMode?.checked) {
            recipes = filterRecipesByPantry(recipes);
        }
        
        // Sort by match count (best matches first)
        recipes = sortByPantryMatch(recipes);
        
        state.currentRecipes = recipes;
        displayRecipes(recipes);
        
    } catch (error) {
        console.error('Pantry search error:', error);
        showNotification('Error searching recipes. Please try again.', 'error');
    } finally {
        loadingDiv.style.display = 'none';
    }
}

// Extract ingredients from MealDB recipe
function extractMealDBIngredients(meal) {
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = meal[`strIngredient${i}`];
        if (ingredient && ingredient.trim()) {
            ingredients.push(ingredient.trim().toLowerCase());
        }
    }
    return ingredients;
}

// Sort recipes by how many pantry ingredients they match
function sortByPantryMatch(recipes) {
    const pantryIngredients = state.pantry.map(item => item.name.toLowerCase().trim());
    
    return recipes.map(recipe => {
        const recipeIngredients = (recipe.ingredients || []).map(i => i.toLowerCase());
        const matchCount = pantryIngredients.filter(ingredient => 
            recipeIngredients.some(ri => ri.includes(ingredient) || ingredient.includes(ri))
        ).length;
        return { ...recipe, matchCount };
    }).sort((a, b) => b.matchCount - a.matchCount);
}

// ===== SEARCH FUNCTIONALITY =====
function initSearch() {
    const searchButton = document.getElementById('searchButton');
    const searchInput = document.getElementById('searchInput');
    
    if (searchButton && searchInput) {
        searchButton.addEventListener('click', performSearch);
        
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
}

async function performSearch() {
    const searchInput = document.getElementById('searchInput');
    const dietFilter = document.getElementById('dietFilter');
    const cuisineFilter = document.getElementById('cuisineFilter');
    const maxTimeFilter = document.getElementById('maxTimeFilter');
    const pantryMode = document.getElementById('pantryMode');
    const resultsDiv = document.getElementById('results');
    const loadingDiv = document.getElementById('loading');
    
    const query = searchInput.value.trim();
    
    if (!query) {
        showNotification('Please enter a search term', 'warning');
        return;
    }
    
    // Show loading
    loadingDiv.style.display = 'flex';
    resultsDiv.innerHTML = '';
    
    try {
        const filters = {
            diet: dietFilter?.value || '',
            cuisine: cuisineFilter?.value || '',
            maxReadyTime: maxTimeFilter?.value || ''
        };
        
        let recipes = await recipeAggregator.searchRecipes(query, filters);
        
        // Add custom recipes to search results
        if (state.customRecipes && state.customRecipes.length > 0) {
            const customMatches = state.customRecipes.filter(recipe => {
                const searchLower = query.toLowerCase();
                const titleMatch = recipe.title.toLowerCase().includes(searchLower);
                const categoryMatch = recipe.category?.toLowerCase().includes(searchLower);
                const ingredientMatch = recipe.ingredients?.some(ing => 
                    ing.toLowerCase().includes(searchLower)
                );
                return titleMatch || categoryMatch || ingredientMatch;
            });
            recipes = [...customMatches, ...recipes];
        }
        
        // Filter by pantry if enabled
        if (pantryMode?.checked && state.pantry.length > 0) {
            recipes = filterRecipesByPantry(recipes);
        }
        
        state.currentRecipes = recipes;
        displayRecipes(recipes);
        
    } catch (error) {
        console.error('Search error:', error);
        showNotification('Error searching recipes. Please try again.', 'error');
    } finally {
        loadingDiv.style.display = 'none';
    }
}

function filterRecipesByPantry(recipes) {
    if (state.pantry.length === 0) {
        showNotification('Add ingredients to your pantry first', 'warning');
        return [];
    }
    
    // Get pantry ingredient names (normalized)
    const pantryIngredients = state.pantry.map(item => 
        item.name.toLowerCase().trim()
    );
    
    // Filter recipes based on ingredient matches
    const filtered = recipes.filter(recipe => {
        // Build searchable text from recipe data
        const recipeIngredients = (recipe.ingredients || []).map(i => i.toLowerCase());
        const searchText = [
            recipe.title,
            recipe.category,
            recipe.area,
            ...recipeIngredients
        ].filter(Boolean).join(' ').toLowerCase();
        
        // Count how many pantry ingredients match the recipe
        const matchCount = pantryIngredients.filter(ingredient => {
            // Check if pantry ingredient appears in recipe ingredients or title
            return searchText.includes(ingredient) || 
                   recipeIngredients.some(ri => ri.includes(ingredient) || ingredient.includes(ri));
        }).length;
        
        return matchCount >= 1; // At least 1 ingredient match
    });
    
    if (filtered.length === 0) {
        showNotification(`No recipes found with your ${state.pantry.length} pantry ingredients. Try adding more ingredients or searching without pantry mode.`, 'info', 5000);
    } else {
        showNotification(`Found ${filtered.length} recipes matching your pantry!`, 'success');
    }
    
    return filtered;
}

function displayRecipes(recipes) {
    const resultsDiv = document.getElementById('results');
    
    if (recipes.length === 0) {
        resultsDiv.innerHTML = '<p class="no-results">No recipes found. Try different search terms!</p>';
        return;
    }
    
    resultsDiv.innerHTML = recipes.map(recipe => `
        <div class="recipe-card ${recipe.source === 'custom' ? 'custom-recipe-card' : ''}" data-id="${recipe.id}" tabindex="0" role="button" aria-label="View details for ${recipe.title}">
            ${recipe.source === 'custom' ? '<div class="custom-badge">Custom</div>' : ''}
            ${generateRatingDisplay(recipe.id)}
            <img src="${recipe.image}" alt="${recipe.title}" class="recipe-image" loading="lazy">
            <div class="recipe-info">
                <h3 class="recipe-title">${recipe.title}</h3>
                <div class="recipe-meta">
                    ${recipe.readyInMinutes ? `<span>⏱️ ${recipe.readyInMinutes} min</span>` : ''}
                    ${recipe.servings ? `<span>🍽️ ${recipe.servings} servings</span>` : ''}
                    ${recipe.category ? `<span>📂 ${recipe.category}</span>` : ''}
                </div>
                <div class="recipe-badges">
                    ${recipe.vegetarian ? '<span class="badge vegetarian">Vegetarian</span>' : ''}
                    ${recipe.vegan ? '<span class="badge vegan">Vegan</span>' : ''}
                    ${recipe.glutenFree ? '<span class="badge gluten-free">Gluten Free</span>' : ''}
                </div>
            </div>
        </div>
    `).join('');
    
    // Add click handlers
    resultsDiv.querySelectorAll('.recipe-card').forEach(card => {
        card.addEventListener('click', () => showRecipeDetails(card.dataset.id));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                showRecipeDetails(card.dataset.id);
            }
        });
    });
}

async function showRecipeDetails(recipeId) {
    const modal = document.getElementById('recipeModal');
    const detailDiv = document.getElementById('recipeDetail');
    
    if (!modal || !detailDiv) return;
    
    detailDiv.innerHTML = '<div class="spinner"></div><p>Loading recipe details...</p>';
    openModal('recipeModal');
    
    try {
        // Check if it's a custom recipe
        if (recipeId.startsWith('custom-')) {
            const recipe = state.customRecipes.find(r => r.id === recipeId);
            if (recipe) {
                renderCustomRecipeDetails(recipe);
            }
            return;
        }
        
        const details = await recipeAggregator.getRecipeDetails(recipeId);
        
        if (recipeId.startsWith('spoon-')) {
            renderSpoonacularDetails(details);
        } else {
            renderMealDBDetails(details);
        }
    } catch (error) {
        console.error('Error loading recipe details:', error);
        detailDiv.innerHTML = '<p class="error">Error loading recipe details. Please try again.</p>';
    }
}

function renderCustomRecipeDetails(recipe) {
    const detailDiv = document.getElementById('recipeDetail');
    
    detailDiv.innerHTML = `
        <div class="custom-recipe-detail">
            <span class="custom-badge-large">Custom Recipe</span>
            <h2>${recipe.title}</h2>
            <div class="recipe-rating-section">
                <label>Rate this recipe:</label>
                ${generateRatingStars(recipe.id)}
            </div>
            <img src="${recipe.image}" alt="${recipe.title}" style="width: 100%; max-width: 500px; border-radius: var(--border-radius);">
            <div class="recipe-meta">
                ${recipe.readyInMinutes ? `<p>⏱️ Ready in ${recipe.readyInMinutes} minutes</p>` : ''}
                ${recipe.servings ? `<p>🍽️ Servings: ${recipe.servings}</p>` : ''}
                ${recipe.category ? `<p>📂 Category: ${recipe.category}</p>` : ''}
            </div>
            <div class="recipe-section">
                <h3>Ingredients</h3>
                <ul>
                    ${recipe.ingredients.map(ing => `<li>${ing}</li>`).join('')}
                </ul>
            </div>
            <div class="recipe-section">
                <h3>Instructions</h3>
                <p style="white-space: pre-line;">${recipe.instructions}</p>
            </div>
        </div>
    `;
}

function renderSpoonacularDetails(recipe) {
    const detailDiv = document.getElementById('recipeDetail');
    const recipeId = `spoon-${recipe.id}`;
    
    detailDiv.innerHTML = `
        <h2>${recipe.title}</h2>
        <div class="recipe-rating-section">
            <label>Rate this recipe:</label>
            ${generateRatingStars(recipeId)}
        </div>
        <img src="${recipe.image}" alt="${recipe.title}" style="width: 100%; max-width: 500px; border-radius: var(--border-radius);">
        <div class="recipe-meta">
            <p>⏱️ Ready in ${recipe.readyInMinutes} minutes</p>
            <p>🍽️ Servings: ${recipe.servings}</p>
            ${recipe.pricePerServing ? `<p>💰 Price per serving: $${(recipe.pricePerServing / 100).toFixed(2)}</p>` : ''}
        </div>
        <div class="recipe-section">
            <h3>Ingredients</h3>
            <ul>
                ${recipe.extendedIngredients.map(ing => `<li>${ing.original}</li>`).join('')}
            </ul>
        </div>
        <div class="recipe-section">
            <h3>Instructions</h3>
            ${recipe.instructions ? `<p>${recipe.instructions}</p>` : '<p>No instructions available.</p>'}
        </div>
        ${recipe.sourceUrl ? `<a href="${recipe.sourceUrl}" target="_blank" class="btn btn-primary">View Full Recipe</a>` : ''}
    `;
}

function renderMealDBDetails(recipe) {
    const detailDiv = document.getElementById('recipeDetail');
    const recipeId = `meal-${recipe.idMeal}`;
    
    // Extract ingredients
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
        const ingredient = recipe[`strIngredient${i}`];
        const measure = recipe[`strMeasure${i}`];
        if (ingredient && ingredient.trim()) {
            ingredients.push(`${measure} ${ingredient}`.trim());
        }
    }
    
    detailDiv.innerHTML = `
        <h2>${recipe.strMeal}</h2>
        <div class="recipe-rating-section">
            <label>Rate this recipe:</label>
            ${generateRatingStars(recipeId)}
        </div>
        <img src="${recipe.strMealThumb}" alt="${recipe.strMeal}" style="width: 100%; max-width: 500px; border-radius: var(--border-radius);">
        <div class="recipe-meta">
            <p>📂 Category: ${recipe.strCategory}</p>
            <p>🌍 Cuisine: ${recipe.strArea}</p>
        </div>
        <div class="recipe-section">
            <h3>Ingredients</h3>
            <ul>
                ${ingredients.map(ing => `<li>${ing}</li>`).join('')}
            </ul>
        </div>
        <div class="recipe-section">
            <h3>Instructions</h3>
            <p style="white-space: pre-line;">${recipe.strInstructions}</p>
        </div>
        ${recipe.strYoutube ? `
            <div class="recipe-section">
                <h3>Video Tutorial</h3>
                <a href="${recipe.strYoutube}" target="_blank" class="btn btn-accent">Watch on YouTube</a>
            </div>
        ` : ''}
    `;
}
