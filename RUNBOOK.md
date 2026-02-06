# Recipe Finder Pro - Runbook

## Overview

Recipe Finder Pro is a complete meal planning web application that aggregates recipes from multiple APIs, tracks pantry inventory, and generates smart weekly meal plans with shopping lists.

**Tech Stack:** HTML5, CSS3, JavaScript (ES6+), LocalStorage  
**APIs:** TheMealDB (free), Spoonacular (premium, optional)

---

## Quick Start

### Running the Application

1. **Open directly in browser:**
   - Double-click `index.html` in the project folder
   - Or right-click → Open with → Your browser

2. **Using a local server (recommended for full functionality):**
   ```powershell
   # Using Python
   python -m http.server 8000
   
   # Using Node.js
   npx serve .
   
   # Using VS Code Live Server extension
   # Right-click index.html → "Open with Live Server"
   ```

3. **Navigate to:** `http://localhost:8000`

---

## Project Structure

```
Recipe/
├── index.html          # Home page - landing and feature overview
├── search.html         # Recipe search with filters
├── pantry.html         # Pantry inventory management
├── my-recipes.html     # Custom recipe CRUD
├── meal-planner.html   # Meal plan generation
├── styles.css          # All styling (1700+ lines)
├── app-core.js         # Shared state, API config, modals
├── search.js           # Search page functionality
├── pantry.js           # Pantry page functionality
├── my-recipes.js       # Custom recipes functionality
├── meal-planner.js     # Meal planning functionality
└── RUNBOOK.md          # This file
```

---

## Configuration

### API Keys

Edit `app-core.js` lines 5-13:

```javascript
const API_CONFIG = {
    spoonacular: {
        baseUrl: 'https://api.spoonacular.com',
        key: 'YOUR_SPOONACULAR_API_KEY'  // Replace with your key
    },
    mealdb: {
        baseUrl: 'https://www.themealdb.com/api/json/v1/1'
        // No key needed - free API
    }
};
```

**Getting API Keys:**
- **Spoonacular:** https://spoonacular.com/food-api (free tier: 150 requests/day)
- **TheMealDB:** No key required (always works)

---

## Features Guide

### 1. Recipe Search (`search.html`)

| Feature | Description |
|---------|-------------|
| Search | Enter keywords to search recipes |
| Diet Filter | Vegetarian, Vegan, Gluten-Free, Keto, Paleo |
| Cuisine Filter | Italian, Mexican, Chinese, Indian, Thai, etc. |
| Time Filter | 15, 30, 45, 60 minutes |
| Pantry Mode | Only show recipes matching pantry ingredients |

### 2. Pantry Management (`pantry.html`)

| Feature | Description |
|---------|-------------|
| Add Ingredient | Type name with autocomplete suggestions |
| Quantity | Set amount with unit (cup, tbsp, lb, g, etc.) |
| Find Recipes | Search recipes using pantry ingredients |
| Clear Pantry | Remove all items |

**Data stored in:** `localStorage.pantry`

### 3. Custom Recipes (`my-recipes.html`)

| Feature | Description |
|---------|-------------|
| Create | Add custom recipes with ingredients/instructions |
| Edit | Modify existing custom recipes |
| Delete | Remove custom recipes |
| Dietary Flags | Mark as vegetarian, vegan, gluten-free |

**Data stored in:** `localStorage.customRecipes`

### 4. Meal Planner (`meal-planner.html`)

| Feature | Description |
|---------|-------------|
| Duration | 3, 7, or 14 day plans |
| Diet Type | Vegetarian, Vegan, Gluten-Free, Keto, Paleo |
| Cuisine | Italian, Mexican, Indian, Thai, etc. |
| Meal Types | Breakfast, Lunch, Dinner, Snack |
| Allergens | Exclude dairy, eggs, nuts, soy, shellfish, fish, wheat, sesame |
| Custom Exclusions | Add specific ingredients to avoid |
| Shopping List | Auto-generate categorized ingredient list |

**Data stored in:** `localStorage.mealPlan`

---

## Data Storage

All data persists in browser LocalStorage:

| Key | Description |
|-----|-------------|
| `pantry` | Array of pantry items with name, quantity, unit |
| `customRecipes` | Array of user-created recipes |
| `mealPlan` | Generated meal plan with recipes per day |
| `shoppingList` | Generated shopping list (temporary) |

### Clearing Data

```javascript
// In browser console (F12)
localStorage.clear();  // Clear ALL data
localStorage.removeItem('pantry');  // Clear only pantry
localStorage.removeItem('customRecipes');  // Clear only custom recipes
localStorage.removeItem('mealPlan');  // Clear only meal plan
```

---

## Troubleshooting

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| Recipes not loading | API rate limit or network | Check console for errors; wait and retry |
| Same meal every day | Small recipe pool | Ensure cuisine filter has enough recipes |
| Shopping list empty | Ingredients not fetched | Wait for full generation; check console |
| Modal text hard to read | CSS issue | Ensure styles.css is loaded |
| Custom recipes not saving | LocalStorage full | Clear old data or browser cache |

### Debug Mode

Open browser console (F12) to see:
- API request/response logs
- Recipe pool sizes during meal plan generation
- Error messages

### Console Commands

```javascript
// View current state
console.log(state);

// View pantry
console.log(state.pantry);

// View custom recipes
console.log(state.customRecipes);

// View meal plan
console.log(state.mealPlan);

// Test API
recipeAggregator.searchRecipes('chicken', {}).then(console.log);

// Test cuisine search
recipeAggregator.searchRecipes('dinner', {cuisine: 'indian'}).then(console.log);
```

---

## API Reference

### TheMealDB Endpoints Used

| Endpoint | Purpose |
|----------|---------|
| `/search.php?s={query}` | Search by name |
| `/filter.php?a={area}` | Filter by area/cuisine |
| `/filter.php?c={category}` | Filter by category |
| `/lookup.php?i={id}` | Get recipe details |

### Supported Cuisines (TheMealDB)

American, British, Canadian, Chinese, French, Greek, Indian, Italian, Japanese, Mexican, Moroccan, Spanish, Thai, Vietnamese

### Spoonacular Endpoints Used

| Endpoint | Purpose |
|----------|---------|
| `/recipes/complexSearch` | Search with filters |
| `/recipes/{id}/information` | Get recipe details |

---

## Maintenance

### Regular Tasks

1. **Clear old meal plans:** Users should clear unused plans periodically
2. **Update API keys:** Rotate Spoonacular keys if rate limited
3. **Browser compatibility:** Test in Chrome, Firefox, Safari, Edge

### Performance Notes

- Meal plan generation fetches 10-15 recipes per meal type
- Shopping list fetches full details for each recipe
- Large meal plans (14 days) may take 10-20 seconds to generate

### Accessibility Features

- Keyboard navigation (Enter/Space on cards)
- ARIA labels on interactive elements
- Screen reader labels on form inputs
- `prefers-reduced-motion` support
- Focus-visible states

---

## Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | ✅ Full support |
| Firefox | 88+ | ✅ Full support |
| Safari | 14+ | ✅ Full support |
| Edge | 90+ | ✅ Full support |
| IE 11 | - | ❌ Not supported |

---

## File Sizes

| File | Size | Purpose |
|------|------|---------|
| styles.css | ~50KB | All styling |
| app-core.js | ~8KB | Core functionality |
| meal-planner.js | ~15KB | Meal planning |
| search.js | ~10KB | Search functionality |
| pantry.js | ~5KB | Pantry management |
| my-recipes.js | ~8KB | Custom recipes |

---

## Contact & Support

**Version:** 1.0.0  
**Last Updated:** February 2026  
**License:** MIT

For issues, check browser console for errors and refer to troubleshooting section above.
