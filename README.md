# Recipe Finder Pro

A comprehensive meal planning solution that aggregates recipes from multiple APIs, tracks your pantry inventory, generates personalized weekly meal plans, and creates smart shopping lists.

## 🌟 Key Features

### 🔍 Multi-API Recipe Aggregation
- **Spoonacular API**: Access 5000+ recipes with detailed nutritional info
- **TheMealDB API**: Free recipes with video tutorials (no API key needed)
- Automatic deduplication and smart result merging
- Fallback system ensures you always get results

### 🏺 Pantry Inventory Management
- Track all your ingredients with quantities and units
- Persistent storage using browser localStorage
- Quick add/remove functionality
- Real-time statistics on available items
- Filter recipes based on what you have

### 📅 Weekly Meal Planner
- Generate personalized meal plans for 3, 7, or 14 days
- Set daily calorie targets (1200-4000 calories)
- Balanced meals for breakfast, lunch, and dinner
- One-click recipe details from meal plans
- Save and load plans automatically

### 🛒 Smart Shopping Lists
- Auto-generate shopping lists from meal plans
- Organized by meal type/category
- Check against pantry to avoid duplicates
- Print, copy, or email your list
- Mobile-friendly format

### 🎯 Advanced Search & Filters
- Search by keywords, ingredients, or dish names
- **Dietary filters**: Vegetarian, Vegan, Gluten-Free, Keto, Paleo, Pescatarian
- **Cuisine filters**: Italian, Mexican, Chinese, Indian, Japanese, Thai, French, Mediterranean, American
- **Meal type filters**: Breakfast, Lunch, Dinner, Snack, Dessert
- **Pantry-only mode**: Show only recipes you can make now
- Combined filter support for precise results

### 💾 Data Persistence
- All pantry data saved locally
- Meal plans stored automatically
- No account required
- Privacy-focused (no data sent to external servers)

## 📁 Project Structure

```
Recipe/
├── index.html          # Main application with all sections
├── styles.css          # Complete styling (974 lines)
├── app.js              # Full application logic with multi-API service
├── README.md           # This file
└── .github/
    └── copilot-instructions.md
```

## 🔑 API Setup

### Spoonacular API (Recommended for Full Features)

1. **Get Your API Key**
   - Visit [Spoonacular API Console](https://spoonacular.com/food-api/console#Dashboard)
   - Sign up for a free account
   - Navigate to your profile to find your API key
   - **Free tier**: 150 requests/day (sufficient for personal use)

2. **Configure the API Key**
   - Open `app.js`
   - Find line 6:
     ```javascript
     key: 'YOUR_SPOONACULAR_API_KEY'
     ```
   - Replace with your actual key:
     ```javascript
     key: 'abc123your-actual-key-here'
     ```
   - Save the file

3. **Security Note**
   - Keep your API key private
   - Don't commit it to public repositories
   - Consider using environment variables for production

### TheMealDB API (Free, No Key Required)

TheMealDB works automatically without any configuration. It provides:
- 300+ free recipes
- Video tutorials
- International cuisines
- No rate limits

The app automatically falls back to TheMealDB if Spoonacular is unavailable.

## 🚀 Getting Started

### Prerequisites

- Modern web browser (Chrome, Firefox, Safari, Edge)
- Spoonacular API key (optional, for full features)
- Local web server (recommended)

### Installation

1. **Clone or Download**
   ```bash
   git clone <repository-url>
   cd Recipe
   ```

2. **Configure API** (Optional but recommended)
   - Add your Spoonacular API key in `app.js` as described above

3. **Run the Application**

   Choose one of these methods:

   **Option A: VS Code Live Server** (Recommended)
   - Install "Live Server" extension
   - Right-click `index.html` → "Open with Live Server"
   - App opens at `http://localhost:5500`

   **Option B: Python HTTP Server**
   ```bash
   python -m http.server 8000
   # Visit http://localhost:8000
   ```

   **Option C: Node.js HTTP Server**
   ```bash
   npm install -g http-server
   http-server
   # Visit http://localhost:8080
   ```

   **Option D: Direct File Open**
   - Double-click `index.html`
   - Note: Some features may be limited due to CORS

## 📖 How to Use

### Searching for Recipes

1. **Basic Search**
   - Enter keywords in the search bar (e.g., "chicken pasta", "vegan dessert")
   - Click Search or press Enter
   - Browse results from both APIs

2. **Advanced Filtering**
   - Select diet type (Vegetarian, Vegan, Keto, etc.)
   - Choose cuisine (Italian, Mexican, Thai, etc.)
   - Pick meal type (Breakfast, Lunch, Dinner)
   - Enable "Only with pantry items" to see recipes you can make now

3. **View Recipe Details**
   - Click any recipe card
   - See full ingredients list
   - Follow step-by-step instructions
   - Check nutritional information
   - Watch video tutorials (TheMealDB recipes)

### Managing Your Pantry

1. **Add Ingredients**
   - Type ingredient name
   - Enter quantity
   - Select unit (cup, lb, oz, g, kg, tbsp, tsp)
   - Click "Add" or press Enter

2. **Track Inventory**
   - View all items in your pantry
   - See current quantities
   - Monitor pantry statistics
   - Check how many recipes you can make

3. **Remove Items**
   - Click the trash icon on any item
   - Automatically updates matching recipes count

### Creating Meal Plans

1. **Generate a Plan**
   - Set your daily calorie target (default: 2000)
   - Choose duration (3, 7, or 14 days)
   - Click "Generate Meal Plan"
   - Wait while the system creates your personalized plan

2. **View Your Plan**
   - See organized meals by day
   - Check total daily calories
   - Click any meal to see full recipe
   - Plans are automatically saved

3. **Manage Plans**
   - Clear plan to start over
   - Plans persist across browser sessions
   - Generate new plans anytime

### Using Shopping Lists

1. **Generate List**
   - Create a meal plan first
   - Click "Shopping List" button
   - List automatically generated from meal plan

2. **Shopping List Actions**
   - **Print**: Print-friendly format
   - **Copy**: Copy to clipboard
   - **Email**: Send via email client
   - Organized by meal category

3. **Smart Features**
   - Checks against pantry inventory
   - Removes items you already have
   - Groups items by category
   - Includes quantities

## 🎨 Customization

### Changing Colors

Edit CSS variables in `styles.css`:

```css
:root {
    --primary-color: #ff6b6b;    /* Main accent color */
    --secondary-color: #2c3e50;  /* Headers and text */
    --accent-color: #ee5a6f;     /* Buttons and highlights */
    --bg-color: #f8f9fa;         /* Background */
}
```

### Adjusting Search Results

In `app.js`, modify `RecipeAggregator` class:

```javascript
// Change number of results
limit: 12  // Default is 12, increase for more results

// Add more API sources
// Implement additional recipe API integrations
```

### Customizing Meal Plans

```javascript
// Adjust calorie distribution
const caloriesPerMeal = Math.floor(calorieTarget / 3);

// Change meal types
const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
```

## 🔧 Technologies Used

- **HTML5**: Semantic markup, modern form elements
- **CSS3**: Flexbox, Grid, CSS Variables, animations
- **JavaScript ES6+**: Classes, async/await, modules, localStorage
- **APIs**:
  - Spoonacular Recipe API
  - TheMealDB API
- **Storage**: Browser localStorage for persistence

## 📊 API Rate Limits & Optimization

### Spoonacular Free Tier
- **150 requests/day**
- Each recipe search: 1 request
- Each recipe detail: 1 request
- Meal plan generation (7 days): ~21 requests

### Conservation Tips
1. **Cache Results**: Results are cached in the session
2. **Use Filters**: Be specific to reduce searches
3. **TheMealDB Fallback**: Free unlimited requests
4. **Meal Plan Wisely**: Generate plans during off-peak hours

### Rate Limit Handling
- Automatic retry with exponential backoff
- Graceful fallback to TheMealDB
- User notifications for rate limits
- Request queuing to prevent spam

## 🌐 Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | ✅ Full Support |
| Firefox | 88+ | ✅ Full Support |
| Safari | 14+ | ✅ Full Support |
| Edge | 90+ | ✅ Full Support |
| Opera | 76+ | ✅ Full Support |

### Required Features
- ES6+ JavaScript
- Fetch API
- localStorage
- CSS Grid & Flexbox
- CSS Custom Properties

## 🐛 Troubleshooting

### "Please configure your API key"
- **Cause**: Spoonacular API key not set
- **Solution**: Add your API key in `app.js` (line 6)
- **Workaround**: App works with TheMealDB without API key

### No Search Results
- **Check**: API key is correct
- **Check**: Not over daily rate limit (150 requests)
- **Check**: Internet connection active
- **Solution**: Try different search terms
- **Solution**: Wait if rate limit exceeded

### CORS Errors
- **Cause**: Opening HTML file directly in browser
- **Solution**: Use a local web server (see Installation)
- **Recommended**: Use VS Code Live Server

### Pantry Data Lost
- **Cause**: Browser cache cleared or private mode
- **Solution**: Export pantry data (feature can be added)
- **Prevention**: Don't use private/incognito mode

### Meal Plan Generation Slow
- **Expected**: Takes 20-30 seconds for 7-day plan
- **Reason**: Multiple API calls with rate limit delays
- **Normal**: Progress notifications shown during generation

### Shopping List Empty
- **Check**: Meal plan was generated first
- **Check**: Meal plan contains recipes
- **Solution**: Generate a new meal plan

## 🔐 Privacy & Security

- **No Account Required**: Use immediately without signup
- **Local Storage Only**: All data stays in your browser
- **No Tracking**: No analytics or tracking scripts
- **API Keys**: Only used for recipe fetching
- **Open Source**: Full transparency in code

## 🚀 Future Enhancements

### Planned Features
- [ ] Export/Import pantry data (JSON, CSV)
- [ ] Favorite recipes collection
- [ ] Custom recipe creation
- [ ] Nutritional tracking and goals
- [ ] Meal prep batch cooking mode
- [ ] Grocery store integration
- [ ] Recipe sharing via URL
- [ ] Dietary restriction profiles
- [ ] Ingredient substitution suggestions
- [ ] Cost estimation for meals
- [ ] Calendar integration
- [ ] Mobile app (PWA)

### API Expansion
- [ ] Tasty API integration
- [ ] Edamam Recipe API
- [ ] Recipe Puppy API
- [ ] Custom recipe database

## 📚 Resources

- [Spoonacular API Docs](https://spoonacular.com/food-api/docs)
- [Spoonacular Console](https://spoonacular.com/food-api/console#Dashboard)
- [TheMealDB API Docs](https://www.themealdb.com/api.php)
- [Spoonacular Pricing](https://spoonacular.com/food-api/pricing)

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests
- Improve documentation

## 📝 License

This project is open source and available for personal and commercial use.

## ⚠️ Disclaimer

This application uses third-party APIs:
- Spoonacular (requires API key, has rate limits)
- TheMealDB (free, unlimited)

Recipe data accuracy, nutritional information, and availability depend on these external services.

## 🆘 Support

Having issues? Check:
1. This README's Troubleshooting section
2. Browser console for error messages (F12)
3. API status at provider websites
4. Internet connection and firewall settings

## 🎯 Quick Start Checklist

- [ ] Download/clone the project
- [ ] Get Spoonacular API key (optional)
- [ ] Add API key to `app.js`
- [ ] Start local server
- [ ] Open in browser
- [ ] Add pantry items
- [ ] Search for recipes
- [ ] Generate meal plan
- [ ] Create shopping list

---

**Created with ❤️ in 2026**
**Powered by Spoonacular API & TheMealDB**

**Version**: 2.0.0  
**Last Updated**: January 31, 2026
