// Meal Planner page functionality
// Meal plan generation and shopping list

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    initMealPlanner();
    renderMealPlan();
});

// ===== HELPER: Get all recipe IDs currently in meal plan =====
function getMealPlanRecipeIds() {
    const ids = new Set();
    if (state.mealPlan && state.mealPlan.length > 0) {
        state.mealPlan.forEach(day => {
            day.meals.forEach(meal => {
                if (meal.recipe && meal.recipe.id) {
                    ids.add(meal.recipe.id);
                }
            });
        });
    }
    return ids;
}

// ===== SWAP MEAL SUGGESTIONS =====
async function showSwapSuggestions(dayNumber, mealType, currentRecipeId) {
    // Get all recipe IDs currently in the meal plan
    const usedRecipeIds = getMealPlanRecipeIds();
    
    // Create modal for swap suggestions
    let swapModal = document.getElementById('swapModal');
    if (!swapModal) {
        swapModal = document.createElement('div');
        swapModal.id = 'swapModal';
        swapModal.className = 'modal';
        swapModal.innerHTML = `
            <div class="modal-content">
                <span class="close" onclick="closeModal('swapModal')">&times;</span>
                <h2>🔄 Swap Meal</h2>
                <p class="swap-info">Day ${dayNumber} - ${mealType}</p>
                <div id="swapSuggestionsContainer">
                    <div class="spinner"></div>
                    <p>Finding alternative recipes...</p>
                </div>
            </div>
        `;
        document.body.appendChild(swapModal);
    } else {
        swapModal.querySelector('.swap-info').textContent = `Day ${dayNumber} - ${mealType}`;
        swapModal.querySelector('#swapSuggestionsContainer').innerHTML = `
            <div class="spinner"></div>
            <p>Finding alternative recipes...</p>
        `;
    }
    
    openModal('swapModal');
    
    try {
        // Search for recipes matching the meal type
        const recipes = await recipeAggregator.searchRecipes(mealType, {});
        
        // Filter out recipes already in the meal plan (including current one)
        const availableRecipes = recipes.filter(r => !usedRecipeIds.has(r.id));
        
        // Shuffle and take top 6 suggestions
        const suggestions = availableRecipes
            .sort(() => Math.random() - 0.5)
            .slice(0, 6);
        
        const container = document.getElementById('swapSuggestionsContainer');
        
        if (suggestions.length === 0) {
            container.innerHTML = `
                <div class="no-suggestions">
                    <p>😕 No alternative recipes found that aren't already in your meal plan.</p>
                    <p>Try generating a shorter meal plan or different meal types for more variety.</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = `
            <p class="suggestions-count">Found ${availableRecipes.length} alternatives (showing ${suggestions.length})</p>
            <div class="swap-suggestions-grid">
                ${suggestions.map(recipe => `
                    <div class="swap-suggestion-card" onclick="swapMeal(${dayNumber}, '${mealType}', '${recipe.id}')" role="button" tabindex="0">
                        <img src="${recipe.image}" alt="${recipe.title}" class="swap-suggestion-image">
                        <div class="swap-suggestion-info">
                            <h4>${recipe.title}</h4>
                            ${recipe.readyInMinutes ? `<p>⏱️ ${recipe.readyInMinutes} min</p>` : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
            <button class="btn btn-secondary" onclick="showSwapSuggestions(${dayNumber}, '${mealType}', '${currentRecipeId}')" style="margin-top: 1rem;">
                🔄 Show Different Options
            </button>
        `;
        
        // Add keyboard handlers
        container.querySelectorAll('.swap-suggestion-card').forEach(card => {
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    card.click();
                }
            });
        });
        
    } catch (error) {
        console.error('Error fetching swap suggestions:', error);
        document.getElementById('swapSuggestionsContainer').innerHTML = `
            <p class="error">Error loading suggestions. Please try again.</p>
        `;
    }
}

async function swapMeal(dayNumber, mealType, newRecipeId) {
    try {
        // Fetch full recipe details
        const recipe = await recipeAggregator.getRecipeDetails(newRecipeId);
        
        if (!recipe) {
            showNotification('Error loading recipe details', 'error');
            return;
        }
        
        // Normalize the recipe
        let normalizedRecipe;
        if (newRecipeId.startsWith('spoon-')) {
            normalizedRecipe = {
                id: newRecipeId,
                title: recipe.title,
                image: recipe.image,
                readyInMinutes: recipe.readyInMinutes,
                servings: recipe.servings,
                vegetarian: recipe.vegetarian,
                vegan: recipe.vegan,
                glutenFree: recipe.glutenFree,
                source: 'spoonacular'
            };
        } else {
            normalizedRecipe = {
                id: newRecipeId,
                title: recipe.strMeal,
                image: recipe.strMealThumb,
                category: recipe.strCategory,
                area: recipe.strArea,
                source: 'themealdb'
            };
        }
        
        // Update the meal plan
        const dayIndex = state.mealPlan.findIndex(d => d.day === dayNumber);
        if (dayIndex !== -1) {
            const mealIndex = state.mealPlan[dayIndex].meals.findIndex(m => m.type === mealType);
            if (mealIndex !== -1) {
                state.mealPlan[dayIndex].meals[mealIndex].recipe = normalizedRecipe;
                saveToStorage();
                renderMealPlan();
                closeModal('swapModal');
                showNotification(`Swapped ${mealType} to ${normalizedRecipe.title}!`, 'success');
            }
        }
    } catch (error) {
        console.error('Error swapping meal:', error);
        showNotification('Error swapping meal. Please try again.', 'error');
    }
}

// ===== MEAL PLANNER =====
function initMealPlanner() {
    const generateBtn = document.getElementById('generatePlanButton');
    const shoppingBtn = document.getElementById('generateShoppingListButton');
    
    if (generateBtn) {
        generateBtn.addEventListener('click', generateMealPlan);
    }
    
    if (shoppingBtn) {
        shoppingBtn.addEventListener('click', generateShoppingList);
    }
    
    // Shopping list modal buttons
    const printBtn = document.getElementById('printShoppingList');
    const copyBtn = document.getElementById('copyShoppingList');
    const emailBtn = document.getElementById('emailShoppingList');
    
    if (printBtn) {
        printBtn.addEventListener('click', printShoppingList);
    }
    
    if (copyBtn) {
        copyBtn.addEventListener('click', copyShoppingList);
    }
    
    if (emailBtn) {
        emailBtn.addEventListener('click', emailShoppingList);
    }
    
    const clearPlanBtn = document.getElementById('clearPlanButton');
    if (clearPlanBtn) {
        clearPlanBtn.addEventListener('click', () => {
            if (state.mealPlan.length === 0) {
                showNotification('No meal plan to clear', 'info');
                return;
            }
            if (confirm('Clear current meal plan?')) {
                state.mealPlan = [];
                saveToStorage();
                renderMealPlan();
                showNotification('Meal plan cleared', 'success');
            }
        });
    }
}

async function generateMealPlan() {
    const calorieTarget = parseInt(document.getElementById('targetCalories').value) || 2000;
    const duration = parseInt(document.getElementById('planDuration').value) || 7;
    const dietPreference = document.getElementById('dietPreference')?.value || '';
    const cuisinePreference = document.getElementById('cuisinePreference')?.value || '';
    
    // Get selected meal types
    const includedMealTypes = [];
    if (document.getElementById('includeBreakfast')?.checked) includedMealTypes.push('breakfast');
    if (document.getElementById('includeLunch')?.checked) includedMealTypes.push('lunch');
    if (document.getElementById('includeDinner')?.checked) includedMealTypes.push('dinner');
    if (document.getElementById('includeSnack')?.checked) includedMealTypes.push('snack');
    
    // Get allergens to exclude
    const excludedAllergens = [];
    if (document.getElementById('excludeDairy')?.checked) excludedAllergens.push('dairy', 'milk', 'cheese', 'butter', 'cream', 'yogurt');
    if (document.getElementById('excludeEggs')?.checked) excludedAllergens.push('egg', 'eggs');
    if (document.getElementById('excludeNuts')?.checked) excludedAllergens.push('nut', 'nuts', 'almond', 'walnut', 'peanut', 'cashew');
    if (document.getElementById('excludeSoy')?.checked) excludedAllergens.push('soy', 'tofu', 'edamame');
    if (document.getElementById('excludeShellfish')?.checked) excludedAllergens.push('shellfish', 'shrimp', 'crab', 'lobster');
    if (document.getElementById('excludeFish')?.checked) excludedAllergens.push('fish', 'salmon', 'tuna', 'cod');
    if (document.getElementById('excludeWheat')?.checked) excludedAllergens.push('wheat', 'flour');
    if (document.getElementById('excludeSesame')?.checked) excludedAllergens.push('sesame', 'tahini');
    
    // Get custom excluded ingredients
    const customExcludeInput = document.getElementById('customExclude')?.value || '';
    const customExcluded = customExcludeInput
        .split(',')
        .map(item => item.trim().toLowerCase())
        .filter(item => item.length > 0);
    
    const allExcluded = [...excludedAllergens, ...customExcluded];
    
    if (includedMealTypes.length === 0) {
        showNotification('Please select at least one meal type', 'warning');
        return;
    }
    
    const container = document.getElementById('mealPlanContainer');
    container.innerHTML = '<div class="spinner"></div><p>Generating your personalized meal plan...</p>';
    showNotification('Creating your meal plan...', 'info', 3000);
    
    try {
        const mealPlan = [];
        const usedRecipeIds = new Set(); // Track used recipes to avoid duplicates
        
        // Pre-fetch recipe pools for each meal type to ensure variety
        const recipePools = {};
        for (const mealType of includedMealTypes) {
            // Try multiple search queries to get more variety
            const searchQueries = [mealType];
            if (cuisinePreference) searchQueries.push(cuisinePreference);
            
            let allRecipes = [];
            
            // Search with different queries to build a larger pool
            for (const query of searchQueries) {
                const filters = {
                    diet: dietPreference,
                    cuisine: cuisinePreference
                };
                
                const recipes = await recipeAggregator.searchRecipes(query, filters);
                allRecipes = [...allRecipes, ...recipes];
            }
            
            // Remove duplicates based on recipe ID
            const uniqueRecipes = Array.from(
                new Map(allRecipes.map(r => [r.id, r])).values()
            );
            
            let recipes = uniqueRecipes;
            
            // Add custom recipes if they match
            if (state.customRecipes && state.customRecipes.length > 0) {
                const customMatches = state.customRecipes.filter(recipe => {
                    // Filter by diet preference
                    if (dietPreference === 'vegetarian' && !recipe.vegetarian) return false;
                    if (dietPreference === 'vegan' && !recipe.vegan) return false;
                    if (dietPreference === 'gluten-free' && !recipe.glutenFree) return false;
                    
                    // Filter by meal type category
                    if (recipe.category && recipe.category.toLowerCase() === mealType) return true;
                    
                    return false;
                });
                recipes = [...customMatches, ...recipes];
            }
            
            // Filter by diet preference if needed
            if (dietPreference) {
                recipes = recipes.filter(recipe => {
                    if (dietPreference === 'vegetarian') return recipe.vegetarian;
                    if (dietPreference === 'vegan') return recipe.vegan;
                    if (dietPreference === 'gluten-free') return recipe.glutenFree;
                    return true;
                });
            }
            
            // Filter out allergens and excluded ingredients
            if (allExcluded.length > 0) {
                console.log('Filtering for allergens:', allExcluded);
                const beforeCount = recipes.length;
                
                recipes = recipes.filter(recipe => {
                    const ingredientList = recipe.ingredients || [];
                    const recipeText = [
                        recipe.title || '',
                        recipe.category || '',
                        recipe.area || '',
                        ...ingredientList
                    ].join(' ').toLowerCase();
                    
                    // Check if recipe contains any excluded ingredients
                    const hasAllergen = allExcluded.some(excluded => 
                        recipeText.includes(excluded)
                    );
                    
                    if (hasAllergen) {
                        const matchedAllergen = allExcluded.find(ex => recipeText.includes(ex));
                        console.log(`Excluding "${recipe.title}" - contains: ${matchedAllergen}`);
                    }
                    
                    return !hasAllergen;
                });
                
                console.log(`Allergen filter: ${beforeCount} -> ${recipes.length} recipes (removed ${beforeCount - recipes.length})`);
            }
            
            // Store shuffled recipes for this meal type
            recipePools[mealType] = recipes.sort(() => Math.random() - 0.5);
            
            // Debug: Log recipe pool size
            console.log(`${mealType} pool size:`, recipePools[mealType].length, 'recipes');
        }
        
        // Check if we have enough unique recipes for the plan
        const totalMealsNeeded = duration * includedMealTypes.length;
        let totalUniqueRecipes = 0;
        for (const mealType of includedMealTypes) {
            totalUniqueRecipes += (recipePools[mealType] || []).length;
        }
        
        if (totalUniqueRecipes < totalMealsNeeded) {
            console.warn(`Warning: Only ${totalUniqueRecipes} unique recipes available for ${totalMealsNeeded} meals. Some meal types may be incomplete.`);
        }
        
        // Now assign recipes to each day
        for (let day = 1; day <= duration; day++) {
            const dayMeals = [];
            
            for (const mealType of includedMealTypes) {
                const availableRecipes = recipePools[mealType] || [];
                
                if (availableRecipes.length > 0) {
                    // Filter out already used recipes - STRICTLY no duplicates
                    const unusedRecipes = availableRecipes.filter(r => !usedRecipeIds.has(r.id));
                    
                    // If no unused recipes available, skip this meal slot
                    if (unusedRecipes.length === 0) {
                        console.warn(`Day ${day} ${mealType}: No unique recipes available, skipping to avoid duplicate`);
                        showNotification(`Not enough unique ${mealType} recipes - some days may be incomplete`, 'warning', 4000);
                        continue;
                    }
                    
                    // Pick a random recipe from unused pool
                    const randomIndex = Math.floor(Math.random() * unusedRecipes.length);
                    const randomRecipe = unusedRecipes[randomIndex];
                    
                    console.log(`Day ${day} ${mealType}:`, randomRecipe.title, `(${unusedRecipes.length} options remaining)`);
                    
                    usedRecipeIds.add(randomRecipe.id);
                    dayMeals.push({
                        type: mealType,
                        recipe: randomRecipe
                    });
                } else {
                    // Fallback to basic search if no recipes found
                    const fallbackRecipes = await recipeAggregator.searchRecipes(mealType, {});
                    if (fallbackRecipes.length > 0) {
                        // Only use recipes not already in the plan
                        const unusedFallback = fallbackRecipes.filter(r => !usedRecipeIds.has(r.id));
                        if (unusedFallback.length === 0) {
                            console.warn(`Day ${day} ${mealType}: No unique fallback recipes available`);
                            continue;
                        }
                        const randomIndex = Math.floor(Math.random() * unusedFallback.length);
                        const randomRecipe = unusedFallback[randomIndex];
                        usedRecipeIds.add(randomRecipe.id);
                        dayMeals.push({
                            type: mealType,
                            recipe: randomRecipe
                        });
                    }
                }
            }
            
            mealPlan.push({
                day: day,
                date: new Date(Date.now() + day * 24 * 60 * 60 * 1000).toLocaleDateString(),
                meals: dayMeals
            });
        }
        
        state.mealPlan = mealPlan;
        saveToStorage();
        renderMealPlan();
        showNotification(`✅ ${duration}-day meal plan created!`, 'success');
        
    } catch (error) {
        console.error('Error generating meal plan:', error);
        showNotification('Error generating meal plan. Please try again.', 'error');
        container.innerHTML = '<p class="error">Error generating meal plan. Please try again.</p>';
    }
}

function renderMealPlan() {
    const container = document.getElementById('mealPlanContainer');
    if (!container) return;
    
    if (state.mealPlan.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-muted);">
                <p style="font-size: 1.1rem;">No meal plan yet. Click "Generate Meal Plan" to create one!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = state.mealPlan.map(day => `
        <div class="meal-day">
            <h3>Day ${day.day} - ${day.date}</h3>
            <div class="meal-list">
                ${day.meals.map(meal => `
                    <div class="meal-card" data-id="${meal.recipe.id}" data-day="${day.day}" data-type="${meal.type}" role="button" tabindex="0" aria-label="View ${meal.type} recipe: ${meal.recipe.title}">
                        <div class="meal-type">${meal.type}</div>
                        <button class="swap-meal-btn" title="Swap this meal" aria-label="Swap ${meal.type}" onclick="event.stopPropagation(); showSwapSuggestions(${day.day}, '${meal.type}', '${meal.recipe.id}')">🔄</button>
                        <img src="${meal.recipe.image}" alt="${meal.recipe.title}" class="meal-image" loading="lazy">
                        <div class="meal-info">
                            <h4 class="meal-title">${meal.recipe.title}</h4>
                            ${meal.recipe.readyInMinutes ? `<p class="meal-time">⏱️ ${meal.recipe.readyInMinutes} min</p>` : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
    
    // Add click handlers
    container.querySelectorAll('.meal-card').forEach(card => {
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

function renderSpoonacularDetails(recipe) {
    const detailDiv = document.getElementById('recipeDetail');
    
    detailDiv.innerHTML = `
        <h2>${recipe.title}</h2>
        <img src="${recipe.image}" alt="${recipe.title}" style="width: 100%; max-width: 500px; border-radius: var(--border-radius);">
        <div class="recipe-meta">
            <p>⏱️ Ready in ${recipe.readyInMinutes} minutes</p>
            <p>🍽️ Servings: ${recipe.servings}</p>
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

// ===== SHOPPING LIST =====
async function generateShoppingList() {
    if (state.mealPlan.length === 0) {
        showNotification('Please generate a meal plan first', 'warning');
        return;
    }
    
    showNotification('Generating shopping list...', 'info', 3000);
    
    const ingredientMap = new Map();
    
    // Unit normalization map
    const unitMap = {
        'cup': 'cup', 'cups': 'cup',
        'tbsp': 'tbsp', 'tbsps': 'tbsp', 'tablespoon': 'tbsp', 'tablespoons': 'tbsp',
        'tsp': 'tsp', 'tsps': 'tsp', 'teaspoon': 'tsp', 'teaspoons': 'tsp',
        'oz': 'oz', 'ounce': 'oz', 'ounces': 'oz',
        'lb': 'lb', 'lbs': 'lb', 'pound': 'lb', 'pounds': 'lb',
        'g': 'g', 'gram': 'g', 'grams': 'g',
        'kg': 'kg', 'kilogram': 'kg', 'kilograms': 'kg',
        'ml': 'ml', 'milliliter': 'ml', 'milliliters': 'ml',
        'l': 'L', 'liter': 'L', 'liters': 'L',
        'clove': 'clove', 'cloves': 'clove',
        'slice': 'slice', 'slices': 'slice',
        'piece': 'piece', 'pieces': 'piece',
        'can': 'can', 'cans': 'can',
        'bunch': 'bunch', 'bunches': 'bunch',
        'head': 'head', 'heads': 'head',
        'sprig': 'sprig', 'sprigs': 'sprig'
    };
    
    // Helper to parse measurement from ingredient string
    function parseMeasurement(ingredientStr) {
        const str = ingredientStr.trim();
        
        // Match patterns like "2 cups", "1/2 tsp", "1.5 oz", "3-4 cloves"
        const measureRegex = /^([\d½¼¾⅓⅔⅛]+(?:[\s\-\/\.]+[\d½¼¾⅓⅔⅛]*)?)\s*(cups?|tbsps?|tsps?|tablespoons?|teaspoons?|oz|ounces?|lbs?|pounds?|g|grams?|kg|ml|liters?|l|cloves?|slices?|pieces?|cans?|bunch|bunches|heads?|sprigs?)?/i;
        
        const match = str.match(measureRegex);
        
        if (match) {
            let amount = match[1];
            // Convert fractions to decimals
            amount = amount
                .replace('½', '.5')
                .replace('¼', '.25')
                .replace('¾', '.75')
                .replace('⅓', '.33')
                .replace('⅔', '.67')
                .replace('⅛', '.125');
            
            // Handle fractions like 1/2
            if (amount.includes('/')) {
                const parts = amount.split('/');
                if (parts.length === 2) {
                    amount = (parseFloat(parts[0]) / parseFloat(parts[1])).toString();
                }
            }
            
            // Handle ranges like 3-4 (take average)
            if (amount.includes('-')) {
                const parts = amount.split('-');
                if (parts.length === 2) {
                    amount = ((parseFloat(parts[0]) + parseFloat(parts[1])) / 2).toString();
                }
            }
            
            const numAmount = parseFloat(amount) || 1;
            const unit = match[2] ? (unitMap[match[2].toLowerCase()] || match[2].toLowerCase()) : 'unit';
            
            return { amount: numAmount, unit: unit };
        }
        
        return { amount: 1, unit: 'unit' };
    }
    
    // Helper function to extract base ingredient name
    function extractBaseIngredient(ingredientStr) {
        // Remove common measurements and numbers
        let base = ingredientStr.toLowerCase()
            .replace(/^[\d½¼¾⅓⅔⅛]+[\d\/\.\s\-]*/g, '') // Remove leading numbers and fractions
            .replace(/\b(cups?|tbsps?|tsps?|tablespoons?|teaspoons?|oz|ounces?|lbs?|pounds?|g|grams?|kg|ml|liters?|pinch|dash|cloves?|slices?|pieces?|sprigs?|bunch|bunches|head|heads|can|cans|large|medium|small|fresh|dried|chopped|minced|diced|sliced|crushed|ground|whole|to taste|optional|for garnish|finely|roughly|thinly|of)\b/gi, '')
            .replace(/[,()]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        
        // Get the main ingredient (usually first 1-2 words after cleanup)
        const words = base.split(' ').filter(w => w.length > 1);
        if (words.length > 2) {
            base = words.slice(0, 2).join(' ');
        }
        
        return base;
    }
    
    // Helper to add ingredient to map
    function addIngredient(fullIngredient, recipeTitle) {
        const baseIngredient = extractBaseIngredient(fullIngredient);
        if (!baseIngredient || baseIngredient.length < 2) return;
        
        const measurement = parseMeasurement(fullIngredient);
        
        if (ingredientMap.has(baseIngredient)) {
            const existing = ingredientMap.get(baseIngredient);
            existing.count++;
            existing.quantities.push(fullIngredient);
            
            // Add to measurements by unit
            if (existing.measurements[measurement.unit]) {
                existing.measurements[measurement.unit] += measurement.amount;
            } else {
                existing.measurements[measurement.unit] = measurement.amount;
            }
            
            if (!existing.recipes.includes(recipeTitle)) {
                existing.recipes.push(recipeTitle);
            }
        } else {
            ingredientMap.set(baseIngredient, {
                name: baseIngredient.charAt(0).toUpperCase() + baseIngredient.slice(1),
                count: 1,
                quantities: [fullIngredient],
                measurements: { [measurement.unit]: measurement.amount },
                recipes: [recipeTitle]
            });
        }
    }
    
    // Collect all recipes from meal plan and fetch their ingredients
    for (const day of state.mealPlan) {
        for (const meal of day.meals) {
            const recipe = meal.recipe;
            
            try {
                // Fetch full recipe details to get ingredients
                if (recipe.id.startsWith('custom-')) {
                    // Custom recipe - ingredients are already in the recipe object
                    const customRecipe = state.customRecipes.find(r => r.id === recipe.id);
                    if (customRecipe && customRecipe.ingredients) {
                        customRecipe.ingredients.forEach(ing => {
                            addIngredient(ing, recipe.title);
                        });
                    }
                } else if (recipe.id.startsWith('meal-')) {
                    // TheMealDB recipe - fetch full details
                    const details = await recipeAggregator.getRecipeDetails(recipe.id);
                    if (details) {
                        // Extract ingredients from MealDB format
                        for (let i = 1; i <= 20; i++) {
                            const ingredient = details[`strIngredient${i}`];
                            const measure = details[`strMeasure${i}`];
                            if (ingredient && ingredient.trim()) {
                                const fullIngredient = `${measure || ''} ${ingredient}`.trim();
                                addIngredient(fullIngredient, recipe.title);
                            }
                        }
                    }
                } else if (recipe.id.startsWith('spoon-')) {
                    // Spoonacular recipe - fetch full details
                    const details = await recipeAggregator.getRecipeDetails(recipe.id);
                    if (details && details.extendedIngredients) {
                        details.extendedIngredients.forEach(ing => {
                            addIngredient(ing.original || ing.name, recipe.title);
                        });
                    }
                }
            } catch (error) {
                console.error(`Error fetching ingredients for ${recipe.title}:`, error);
            }
        }
    }
    
    // Convert map to array and sort by category then name
    state.shoppingList = Array.from(ingredientMap.values()).sort((a, b) => 
        a.name.localeCompare(b.name)
    );
    
    displayShoppingList();
    showNotification(`Shopping list ready with ${state.shoppingList.length} ingredients!`, 'success');
}

function displayShoppingList() {
    const itemsDiv = document.getElementById('shoppingListItems');
    
    if (state.shoppingList.length === 0) {
        itemsDiv.innerHTML = '<p>No items in shopping list.</p>';
        return;
    }
    
    // Categorize ingredients
    const categories = {
        'Produce': ['tomato', 'onion', 'garlic', 'pepper', 'lettuce', 'carrot', 'potato', 'celery', 'spinach', 'broccoli', 'cucumber', 'lemon', 'lime', 'ginger', 'cilantro', 'parsley', 'basil', 'mint', 'chili', 'bell pepper', 'mushroom', 'zucchini', 'eggplant', 'cabbage', 'cauliflower', 'corn', 'peas', 'beans', 'avocado', 'apple', 'banana'],
        'Meat & Protein': ['chicken', 'beef', 'pork', 'lamb', 'fish', 'salmon', 'tuna', 'shrimp', 'egg', 'tofu', 'turkey', 'bacon', 'sausage', 'ham', 'steak', 'ground'],
        'Dairy': ['milk', 'cheese', 'butter', 'cream', 'yogurt', 'sour cream', 'parmesan', 'mozzarella', 'cheddar', 'feta'],
        'Pantry': ['flour', 'sugar', 'salt', 'oil', 'vinegar', 'rice', 'pasta', 'bread', 'soy sauce', 'tomato paste', 'stock', 'broth', 'coconut', 'honey', 'maple', 'mustard', 'ketchup', 'mayonnaise'],
        'Spices': ['cumin', 'paprika', 'cinnamon', 'oregano', 'thyme', 'rosemary', 'bay', 'curry', 'turmeric', 'coriander', 'nutmeg', 'pepper', 'chili powder', 'cayenne', 'garam masala']
    };
    
    const categorized = {
        'Produce': [],
        'Meat & Protein': [],
        'Dairy': [],
        'Pantry': [],
        'Spices': [],
        'Other': []
    };
    
    state.shoppingList.forEach(item => {
        const itemLower = item.name.toLowerCase();
        let placed = false;
        
        for (const [category, keywords] of Object.entries(categories)) {
            if (keywords.some(keyword => itemLower.includes(keyword))) {
                categorized[category].push(item);
                placed = true;
                break;
            }
        }
        
        if (!placed) {
            categorized['Other'].push(item);
        }
    });
    
    // Remove empty categories
    Object.keys(categorized).forEach(key => {
        if (categorized[key].length === 0) delete categorized[key];
    });
    
    // Helper to format measurements
    function formatMeasurements(measurements) {
        if (!measurements) return '';
        
        const parts = [];
        for (const [unit, amount] of Object.entries(measurements)) {
            // Format amount nicely (round to 1 decimal if needed)
            let formattedAmount = amount;
            if (amount % 1 !== 0) {
                formattedAmount = amount.toFixed(1).replace(/\.0$/, '');
            }
            
            // Pluralize unit if needed
            let displayUnit = unit;
            if (amount > 1 && unit !== 'unit') {
                if (unit === 'cup') displayUnit = 'cups';
                else if (unit === 'clove') displayUnit = 'cloves';
                else if (unit === 'slice') displayUnit = 'slices';
                else if (unit === 'piece') displayUnit = 'pieces';
                else if (unit === 'can') displayUnit = 'cans';
                else if (unit === 'bunch') displayUnit = 'bunches';
                else if (unit === 'head') displayUnit = 'heads';
                else if (unit === 'sprig') displayUnit = 'sprigs';
            }
            
            if (unit === 'unit') {
                parts.push(`${formattedAmount}`);
            } else {
                parts.push(`${formattedAmount} ${displayUnit}`);
            }
        }
        
        return parts.join(' + ');
    }
    
    itemsDiv.innerHTML = Object.entries(categorized).map(([category, items]) => `
        <div class="shopping-category">
            <h3>${getCategoryEmoji(category)} ${category} <span class="category-count">(${items.length})</span></h3>
            <ul class="shopping-items">
                ${items.map(item => {
                    const measurementText = formatMeasurements(item.measurements);
                    return `
                    <li class="shopping-list-item">
                        <label class="shopping-item">
                            <input type="checkbox">
                            <span class="ingredient-name">${item.name}</span>
                            <span class="ingredient-amount">${measurementText}</span>
                        </label>
                    </li>
                    `;
                }).join('')}
            </ul>
        </div>
    `).join('');
    
    // Add total count
    const totalCount = state.shoppingList.length;
    itemsDiv.insertAdjacentHTML('afterbegin', `
        <div class="shopping-summary">
            <strong>Total: ${totalCount} items</strong> across ${Object.keys(categorized).length} categories
        </div>
    `);
    
    openModal('shoppingListModal');
}

function getCategoryEmoji(category) {
    const emojis = {
        'Produce': '🥬',
        'Meat & Protein': '🥩',
        'Dairy': '🧈',
        'Pantry': '🫙',
        'Spices': '🧂',
        'Other': '📦'
    };
    return emojis[category] || '📦';
}

function printShoppingList() {
    window.print();
}

function formatMeasurementsForText(measurements) {
    if (!measurements) return '';
    
    const parts = [];
    for (const [unit, amount] of Object.entries(measurements)) {
        let formattedAmount = amount;
        if (amount % 1 !== 0) {
            formattedAmount = amount.toFixed(1).replace(/\.0$/, '');
        }
        
        let displayUnit = unit;
        if (amount > 1 && unit !== 'unit') {
            if (unit === 'cup') displayUnit = 'cups';
            else if (unit === 'clove') displayUnit = 'cloves';
            else if (unit === 'slice') displayUnit = 'slices';
            else if (unit === 'piece') displayUnit = 'pieces';
            else if (unit === 'can') displayUnit = 'cans';
        }
        
        if (unit === 'unit') {
            parts.push(`${formattedAmount}`);
        } else {
            parts.push(`${formattedAmount} ${displayUnit}`);
        }
    }
    
    return parts.join(' + ');
}

function copyShoppingList() {
    let text = '🛒 SHOPPING LIST\n\n';
    text += state.shoppingList.map(item => {
        const amount = formatMeasurementsForText(item.measurements);
        return `☐ ${item.name} - ${amount}`;
    }).join('\n');
    
    navigator.clipboard.writeText(text).then(() => {
        showNotification('Shopping list copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Copy failed:', err);
        showNotification('Failed to copy to clipboard', 'error');
    });
}

function emailShoppingList() {
    const subject = encodeURIComponent('My Meal Plan Shopping List');
    let body = '🛒 SHOPPING LIST\n\n';
    body += state.shoppingList.map(item => {
        const amount = formatMeasurementsForText(item.measurements);
        return `☐ ${item.name} - ${amount}`;
    }).join('\n');
    
    window.location.href = `mailto:?subject=${subject}&body=${encodeURIComponent(body)}`;
}
