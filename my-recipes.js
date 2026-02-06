// My Recipes page functionality
// Custom recipe creation and management

let editingRecipeId = null;

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    initMyRecipes();
    renderCustomRecipes();
    updateStats();
});

function initMyRecipes() {
    const addBtn = document.getElementById('addRecipeBtn');
    const cancelBtn = document.getElementById('cancelRecipeBtn');
    const form = document.getElementById('customRecipeForm');
    
    if (addBtn) {
        addBtn.addEventListener('click', () => openRecipeForm());
    }
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            closeModal('recipeFormModal');
            resetForm();
        });
    }
    
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            saveCustomRecipe();
        });
    }
}

function openRecipeForm(recipeId = null) {
    const modal = document.getElementById('recipeFormModal');
    const modalTitle = document.getElementById('formModalTitle');
    
    if (recipeId) {
        // Edit mode
        editingRecipeId = recipeId;
        const recipe = state.customRecipes.find(r => r.id === recipeId);
        if (recipe) {
            modalTitle.textContent = 'Edit Recipe';
            populateForm(recipe);
        }
    } else {
        // Create mode
        editingRecipeId = null;
        modalTitle.textContent = 'Create New Recipe';
        resetForm();
    }
    
    openModal('recipeFormModal');
}

function populateForm(recipe) {
    document.getElementById('recipeTitle').value = recipe.title || '';
    document.getElementById('recipeImage').value = recipe.image || '';
    document.getElementById('recipeCategory').value = recipe.category || '';
    document.getElementById('recipeTime').value = recipe.readyInMinutes || '';
    document.getElementById('recipeServings').value = recipe.servings || '';
    document.getElementById('recipeVegetarian').checked = recipe.vegetarian || false;
    document.getElementById('recipeVegan').checked = recipe.vegan || false;
    document.getElementById('recipeGlutenFree').checked = recipe.glutenFree || false;
    document.getElementById('recipeIngredients').value = recipe.ingredients?.join('\n') || '';
    document.getElementById('recipeInstructions').value = recipe.instructions || '';
}

function resetForm() {
    document.getElementById('customRecipeForm').reset();
    editingRecipeId = null;
}

function saveCustomRecipe() {
    const title = document.getElementById('recipeTitle').value.trim();
    const image = document.getElementById('recipeImage').value.trim();
    const category = document.getElementById('recipeCategory').value;
    const time = parseInt(document.getElementById('recipeTime').value) || 0;
    const servings = parseInt(document.getElementById('recipeServings').value) || 0;
    const vegetarian = document.getElementById('recipeVegetarian').checked;
    const vegan = document.getElementById('recipeVegan').checked;
    const glutenFree = document.getElementById('recipeGlutenFree').checked;
    const ingredientsText = document.getElementById('recipeIngredients').value.trim();
    const instructions = document.getElementById('recipeInstructions').value.trim();
    
    if (!title || !ingredientsText || !instructions) {
        showNotification('Please fill in all required fields', 'warning');
        return;
    }
    
    // Parse ingredients (one per line)
    const ingredients = ingredientsText.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0);
    
    const recipe = {
        id: editingRecipeId || `custom-${Date.now()}`,
        title,
        image: image || 'https://via.placeholder.com/400x300/1a5f4a/ffffff?text=Custom+Recipe',
        category,
        readyInMinutes: time,
        servings,
        vegetarian,
        vegan,
        glutenFree,
        ingredients,
        instructions,
        source: 'custom',
        createdAt: editingRecipeId ? 
            state.customRecipes.find(r => r.id === editingRecipeId)?.createdAt : 
            new Date().toISOString()
    };
    
    if (editingRecipeId) {
        // Update existing
        const index = state.customRecipes.findIndex(r => r.id === editingRecipeId);
        if (index !== -1) {
            state.customRecipes[index] = recipe;
            showNotification('Recipe updated successfully!', 'success');
        }
    } else {
        // Add new
        state.customRecipes.push(recipe);
        showNotification('Recipe created successfully!', 'success');
    }
    
    saveToStorage();
    renderCustomRecipes();
    updateStats();
    closeModal('recipeFormModal');
    resetForm();
}

function renderCustomRecipes() {
    const grid = document.getElementById('customRecipesGrid');
    if (!grid) return;
    
    if (state.customRecipes.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: var(--text-muted);">
                <p style="font-size: 1.2rem; margin-bottom: 1rem;">No custom recipes yet</p>
                <p>Click "Create New Recipe" to add your first recipe!</p>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = state.customRecipes.map(recipe => `
        <div class="recipe-card custom-recipe-card" data-id="${recipe.id}">
            <div class="custom-badge">Custom</div>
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
                <div class="recipe-actions">
                    <button class="btn-action btn-view" data-id="${recipe.id}" aria-label="View recipe details">
                        👁️ View
                    </button>
                    <button class="btn-action btn-edit" data-id="${recipe.id}" aria-label="Edit recipe">
                        ✏️ Edit
                    </button>
                    <button class="btn-action btn-delete" data-id="${recipe.id}" aria-label="Delete recipe">
                        🗑️ Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
    
    // Add event listeners
    grid.querySelectorAll('.btn-view').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            showCustomRecipeDetails(btn.dataset.id);
        });
    });
    
    grid.querySelectorAll('.btn-edit').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            openRecipeForm(btn.dataset.id);
        });
    });
    
    grid.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            deleteCustomRecipe(btn.dataset.id);
        });
    });
}

function showCustomRecipeDetails(recipeId) {
    const recipe = state.customRecipes.find(r => r.id === recipeId);
    if (!recipe) return;
    
    const detailDiv = document.getElementById('recipeDetail');
    if (!detailDiv) return;
    
    detailDiv.innerHTML = `
        <div class="custom-recipe-detail">
            <span class="custom-badge-large">Custom Recipe</span>
            <h2>${recipe.title}</h2>
            <img src="${recipe.image}" alt="${recipe.title}" style="width: 100%; max-width: 500px; border-radius: var(--border-radius);">
            <div class="recipe-meta">
                ${recipe.readyInMinutes ? `<p>⏱️ Ready in ${recipe.readyInMinutes} minutes</p>` : ''}
                ${recipe.servings ? `<p>🍽️ Servings: ${recipe.servings}</p>` : ''}
                ${recipe.category ? `<p>📂 Category: ${recipe.category}</p>` : ''}
            </div>
            <div class="recipe-badges">
                ${recipe.vegetarian ? '<span class="badge vegetarian">Vegetarian</span>' : ''}
                ${recipe.vegan ? '<span class="badge vegan">Vegan</span>' : ''}
                ${recipe.glutenFree ? '<span class="badge gluten-free">Gluten Free</span>' : ''}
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
            <div class="recipe-detail-actions">
                <button class="btn btn-secondary" onclick="openRecipeForm('${recipe.id}')">Edit Recipe</button>
            </div>
        </div>
    `;
    
    openModal('recipeModal');
}

function deleteCustomRecipe(recipeId) {
    const recipe = state.customRecipes.find(r => r.id === recipeId);
    if (!recipe) return;
    
    if (confirm(`Are you sure you want to delete "${recipe.title}"?`)) {
        state.customRecipes = state.customRecipes.filter(r => r.id !== recipeId);
        saveToStorage();
        renderCustomRecipes();
        updateStats();
        showNotification('Recipe deleted', 'success');
    }
}

function updateStats() {
    const countEl = document.getElementById('customRecipeCount');
    if (countEl) {
        countEl.textContent = state.customRecipes.length;
    }
}
