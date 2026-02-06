// AI Assistant functionality
// Integrates with OpenAI GPT-4 or Google Gemini for cooking assistance

// ===== AI CONFIGURATION =====
let AI_CONFIG = {
    provider: 'openai',
    apiKey: '',
    // Use local proxy endpoints to avoid CORS
    endpoints: {
        openai: '/api/openai',
        openaiVision: '/api/openai/vision',
        gemini: '/api/gemini',
        geminiVision: '/api/gemini/vision'
    },
    models: {
        openai: 'gpt-3.5-turbo',
        gemini: 'gemini-1.5-flash'
    }
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    // Load config from localStorage first
    loadAIConfig();
    initAI();
    initImageUpload();
    loadChatHistory();
});

function loadAIConfig() {
    const savedProvider = localStorage.getItem('aiProvider');
    const savedKey = localStorage.getItem('aiApiKey');
    
    if (savedProvider) {
        AI_CONFIG.provider = savedProvider;
    }
    if (savedKey) {
        AI_CONFIG.apiKey = savedKey;
    }
}

function initAI() {
    // Check if API key is configured
    updateApiStatus();
    
    // Load saved provider selection into modal
    const savedProvider = localStorage.getItem('aiProvider');
    if (savedProvider) {
        const radio = document.querySelector(`input[name="aiProvider"][value="${savedProvider}"]`);
        if (radio) radio.checked = true;
    }
    
    // Load saved API key into modal input
    const savedKey = localStorage.getItem('aiApiKey');
    if (savedKey) {
        const keyInput = document.getElementById('aiApiKey');
        if (keyInput) keyInput.value = savedKey;
    }
}

function updateApiStatus() {
    const banner = document.getElementById('apiSetupBanner');
    const settingsBar = document.getElementById('aiSettingsBar');
    const providerDisplay = document.getElementById('currentProviderDisplay');
    
    if (AI_CONFIG.apiKey) {
        // Key is configured - hide banner, show settings
        if (banner) banner.style.display = 'none';
        if (settingsBar) settingsBar.style.display = 'flex';
        if (providerDisplay) {
            const providerName = AI_CONFIG.provider === 'openai' ? 'OpenAI' : 'Google Gemini';
            providerDisplay.textContent = `Provider: ${providerName}`;
        }
    } else {
        // No key - show banner, hide settings
        if (banner) banner.style.display = 'block';
        if (settingsBar) settingsBar.style.display = 'none';
    }
}

function clearApiKey() {
    if (confirm('Are you sure you want to clear your API key?')) {
        localStorage.removeItem('aiProvider');
        localStorage.removeItem('aiApiKey');
        AI_CONFIG.provider = 'openai';
        AI_CONFIG.apiKey = '';
        updateApiStatus();
        showNotification('API key cleared', 'success');
    }
}

function saveApiKey() {
    console.log('saveApiKey called');
    
    const providerRadio = document.querySelector('input[name="aiProvider"]:checked');
    const apiKeyInput = document.getElementById('aiApiKey');
    
    console.log('Provider radio:', providerRadio);
    console.log('API key input:', apiKeyInput);
    
    if (!providerRadio) {
        showNotification('Please select a provider', 'warning');
        return;
    }
    
    const provider = providerRadio.value;
    const apiKey = apiKeyInput ? apiKeyInput.value.trim() : '';
    
    console.log('Provider:', provider);
    console.log('API key length:', apiKey.length);
    
    if (!apiKey) {
        showNotification('Please enter an API key', 'warning');
        return;
    }
    
    try {
        localStorage.setItem('aiProvider', provider);
        localStorage.setItem('aiApiKey', apiKey);
        console.log('Saved to localStorage');
        
        // Verify it was saved
        console.log('Verify - Provider:', localStorage.getItem('aiProvider'));
        console.log('Verify - Key exists:', !!localStorage.getItem('aiApiKey'));
        
        AI_CONFIG.provider = provider;
        AI_CONFIG.apiKey = apiKey;
        
        updateApiStatus();
        closeModal('apiKeyModal');
        showNotification('API key saved successfully!', 'success');
    } catch (e) {
        console.error('Error saving to localStorage:', e);
        showNotification('Error saving API key: ' + e.message, 'error');
    }
}

// ===== AI API CALLS =====
async function callAI(prompt, systemPrompt = '') {
    if (!AI_CONFIG.apiKey) {
        showNotification('Please configure your AI API key first', 'warning');
        openModal('apiKeyModal');
        return null;
    }
    
    try {
        if (AI_CONFIG.provider === 'openai') {
            return await callOpenAI(prompt, systemPrompt);
        } else {
            return await callGemini(prompt, systemPrompt);
        }
    } catch (error) {
        console.error('AI API Error:', error);
        
        // Check for common errors
        if (error.message.includes('Failed to fetch') || error.name === 'TypeError') {
            throw new Error('Network error. If running locally, you need to use a local server. Try: npx serve or python -m http.server');
        }
        throw error;
    }
}

async function callOpenAI(prompt, systemPrompt) {
    const messages = [];
    
    if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
    }
    messages.push({ role: 'user', content: prompt });
    
    const response = await fetch(AI_CONFIG.endpoints.openai, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            apiKey: AI_CONFIG.apiKey,
            model: AI_CONFIG.models.openai,
            messages: messages,
            max_tokens: 2000
        })
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'OpenAI API error');
    }
    
    const data = await response.json();
    return data.choices[0].message.content;
}

async function callGemini(prompt, systemPrompt) {
    const fullPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
    
    const response = await fetch(AI_CONFIG.endpoints.gemini, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            apiKey: AI_CONFIG.apiKey,
            contents: [{
                parts: [{ text: fullPrompt }]
            }],
            generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 2000
            }
        })
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Gemini API error');
    }
    
    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}

// ===== FEATURE: RECIPE GENERATOR =====
async function generateRecipe() {
    const ingredients = document.getElementById('generatorIngredients').value.trim();
    const cuisine = document.getElementById('generatorCuisine').value;
    const diet = document.getElementById('generatorDiet').value;
    const resultDiv = document.getElementById('generatorResult');
    
    if (!ingredients) {
        showNotification('Please enter some ingredients', 'warning');
        return;
    }
    
    resultDiv.innerHTML = '<div class="loading-spinner"></div><p>Generating your recipe...</p>';
    
    const systemPrompt = `You are a professional chef and recipe creator. Create detailed, practical recipes that are easy to follow. Format your response in a clear structure with:
- Recipe name
- Brief description
- Prep time and cook time
- Servings
- Ingredients list with measurements
- Step-by-step instructions
- Tips or variations (optional)`;
    
    let prompt = `Create a delicious recipe using these ingredients: ${ingredients}`;
    if (cuisine) prompt += `\nCuisine style: ${cuisine}`;
    if (diet) prompt += `\nDietary requirement: ${diet}`;
    prompt += `\nMake sure the recipe is practical and uses mostly the provided ingredients, adding only common pantry staples if needed.`;
    
    try {
        const response = await callAI(prompt, systemPrompt);
        if (response) {
            resultDiv.innerHTML = `
                <div class="ai-response">
                    <h4>✨ Generated Recipe</h4>
                    <div class="recipe-content">${formatAIResponse(response)}</div>
                    <button class="btn btn-secondary" onclick="saveGeneratedRecipe()">💾 Save to My Recipes</button>
                </div>
            `;
            // Store for potential saving
            window.lastGeneratedRecipe = response;
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error-message">❌ Error: ${error.message}</div>`;
    }
}

function saveGeneratedRecipe() {
    if (!window.lastGeneratedRecipe) return;
    
    // Parse the generated recipe and save to custom recipes
    const recipe = {
        id: 'custom-' + Date.now(),
        title: 'AI Generated Recipe',
        instructions: window.lastGeneratedRecipe,
        ingredients: [],
        image: 'https://via.placeholder.com/400x300?text=AI+Recipe',
        source: 'custom',
        createdAt: new Date().toISOString()
    };
    
    state.customRecipes.push(recipe);
    saveToStorage();
    showNotification('Recipe saved to My Recipes!', 'success');
}

// ===== FEATURE: INGREDIENT SUBSTITUTIONS =====
async function findSubstitution() {
    const ingredient = document.getElementById('substituteIngredient').value.trim();
    const reason = document.getElementById('substituteReason').value;
    const resultDiv = document.getElementById('substitutionResult');
    
    if (!ingredient) {
        showNotification('Please enter an ingredient to substitute', 'warning');
        return;
    }
    
    resultDiv.innerHTML = '<div class="loading-spinner"></div><p>Finding substitutes...</p>';
    
    const systemPrompt = `You are a culinary expert specializing in ingredient substitutions. Provide practical alternatives that work well in cooking and baking. For each substitute, explain:
- The substitute and ratio/amount to use
- How it affects the dish (taste, texture)
- Best use cases
- Any adjustments needed`;
    
    let prompt = `What are the best substitutes for ${ingredient} in cooking/baking?`;
    if (reason === 'allergy') prompt += ' The person has an allergy to this ingredient.';
    if (reason === 'vegan') prompt += ' Looking for vegan alternatives only.';
    if (reason === 'unavailable') prompt += ' Just need alternatives because they don\'t have it.';
    if (reason === 'healthier') prompt += ' Looking for healthier alternatives.';
    prompt += ' Provide 3-5 good options.';
    
    try {
        const response = await callAI(prompt, systemPrompt);
        if (response) {
            resultDiv.innerHTML = `
                <div class="ai-response">
                    <h4>🔄 Substitutes for ${ingredient}</h4>
                    <div class="substitution-content">${formatAIResponse(response)}</div>
                </div>
            `;
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error-message">❌ Error: ${error.message}</div>`;
    }
}

// ===== FEATURE: IMAGE RECOGNITION =====
let uploadedImageData = null;

function initImageUpload() {
    const input = document.getElementById('foodImageInput');
    const uploadArea = document.getElementById('imageUploadArea');
    const preview = document.getElementById('imagePreview');
    const analyzeBtn = document.getElementById('analyzeImageBtn');
    
    input.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleImageUpload(file);
        }
    });
    
    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('image/')) {
            handleImageUpload(file);
        }
    });
}

function handleImageUpload(file) {
    const reader = new FileReader();
    const preview = document.getElementById('imagePreview');
    const placeholder = document.querySelector('.upload-placeholder');
    const analyzeBtn = document.getElementById('analyzeImageBtn');
    
    reader.onload = (e) => {
        uploadedImageData = e.target.result;
        preview.src = uploadedImageData;
        preview.style.display = 'block';
        placeholder.style.display = 'none';
        analyzeBtn.disabled = false;
    };
    
    reader.readAsDataURL(file);
}

async function analyzeImage() {
    if (!uploadedImageData) {
        showNotification('Please upload an image first', 'warning');
        return;
    }
    
    if (!AI_CONFIG.apiKey) {
        showNotification('Please configure your AI API key first', 'warning');
        openModal('apiKeyModal');
        return;
    }
    
    const resultDiv = document.getElementById('imageResult');
    resultDiv.innerHTML = '<div class="loading-spinner"></div><p>Analyzing image...</p>';
    
    const imagePrompt = 'What dish is shown in this image? Please identify the food and provide: 1) The name of the dish, 2) A brief description, 3) Key ingredients you can identify, 4) A simple recipe to make it.';
    
    // Use proxy endpoints for image analysis
    if (AI_CONFIG.provider === 'openai') {
        try {
            const response = await fetch(AI_CONFIG.endpoints.openaiVision, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    apiKey: AI_CONFIG.apiKey,
                    messages: [{
                        role: 'user',
                        content: [
                            { type: 'text', text: imagePrompt },
                            { type: 'image_url', image_url: { url: uploadedImageData } }
                        ]
                    }],
                    max_tokens: 1500
                })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'Failed to analyze image');
            }
            
            const data = await response.json();
            const result = data.choices[0].message.content;
            
            resultDiv.innerHTML = `
                <div class="ai-response">
                    <h4>📸 Image Analysis</h4>
                    <div class="image-analysis-content">${formatAIResponse(result)}</div>
                </div>
            `;
        } catch (error) {
            resultDiv.innerHTML = `<div class="error-message">❌ Error: ${error.message}</div>`;
        }
    } else {
        // Gemini Vision
        try {
            const base64Image = uploadedImageData.split(',')[1];
            const response = await fetch(AI_CONFIG.endpoints.geminiVision, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    apiKey: AI_CONFIG.apiKey,
                    contents: [{
                        parts: [
                            { text: imagePrompt },
                            { inline_data: { mime_type: 'image/jpeg', data: base64Image } }
                        ]
                    }]
                })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'Failed to analyze image');
            }
            
            const data = await response.json();
            const result = data.candidates[0].content.parts[0].text;
            
            resultDiv.innerHTML = `
                <div class="ai-response">
                    <h4>📸 Image Analysis</h4>
                    <div class="image-analysis-content">${formatAIResponse(result)}</div>
                </div>
            `;
        } catch (error) {
            resultDiv.innerHTML = `<div class="error-message">❌ Error: ${error.message}</div>`;
        }
    }
}

// ===== FEATURE: NUTRITIONAL ANALYSIS =====
async function analyzeNutrition() {
    const ingredients = document.getElementById('nutritionInput').value.trim();
    const resultDiv = document.getElementById('nutritionResult');
    
    if (!ingredients) {
        showNotification('Please enter ingredients with quantities', 'warning');
        return;
    }
    
    resultDiv.innerHTML = '<div class="loading-spinner"></div><p>Analyzing nutrition...</p>';
    
    const systemPrompt = `You are a registered dietitian and nutrition expert. Analyze the nutritional content of meals accurately. Provide:
- Total calories
- Macronutrients (protein, carbs, fat) in grams
- Key micronutrients
- Dietary considerations
Format the response clearly with a summary table.`;
    
    const prompt = `Analyze the nutritional content of a meal with these ingredients:\n${ingredients}\n\nProvide estimated nutritional information per serving.`;
    
    try {
        const response = await callAI(prompt, systemPrompt);
        if (response) {
            resultDiv.innerHTML = `
                <div class="ai-response">
                    <h4>📊 Nutritional Analysis</h4>
                    <div class="nutrition-content">${formatAIResponse(response)}</div>
                </div>
            `;
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error-message">❌ Error: ${error.message}</div>`;
    }
}

// ===== FEATURE: RECIPE SCALING =====
async function scaleRecipe() {
    const recipe = document.getElementById('scaleRecipe').value.trim();
    const original = parseInt(document.getElementById('originalServings').value) || 4;
    const target = parseInt(document.getElementById('targetServings').value) || 8;
    const resultDiv = document.getElementById('scaleResult');
    
    if (!recipe) {
        showNotification('Please enter recipe ingredients', 'warning');
        return;
    }
    
    resultDiv.innerHTML = '<div class="loading-spinner"></div><p>Scaling recipe...</p>';
    
    const systemPrompt = `You are a professional chef expert in recipe scaling. When scaling recipes:
- Convert measurements intelligently (don't say "1.5 eggs", suggest "2 eggs" or techniques)
- Round to practical measurements
- Note any adjustments needed for cooking time or technique
- Flag ingredients that don't scale linearly (like yeast, baking powder)`;
    
    const prompt = `Scale this recipe from ${original} servings to ${target} servings:\n\n${recipe}\n\nProvide the scaled ingredients and any important notes about the scaling.`;
    
    try {
        const response = await callAI(prompt, systemPrompt);
        if (response) {
            resultDiv.innerHTML = `
                <div class="ai-response">
                    <h4>📏 Scaled Recipe (${target} servings)</h4>
                    <div class="scaled-content">${formatAIResponse(response)}</div>
                </div>
            `;
        }
    } catch (error) {
        resultDiv.innerHTML = `<div class="error-message">❌ Error: ${error.message}</div>`;
    }
}

// ===== FEATURE: COOKING CHATBOT =====
let chatHistory = [];

function loadChatHistory() {
    const saved = localStorage.getItem('aiChatHistory');
    if (saved) {
        chatHistory = JSON.parse(saved);
        // Don't restore old messages to keep it fresh
    }
}

function saveChatHistory() {
    // Keep only last 20 messages
    if (chatHistory.length > 20) {
        chatHistory = chatHistory.slice(-20);
    }
    localStorage.setItem('aiChatHistory', JSON.stringify(chatHistory));
}

async function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add user message to chat
    addChatMessage('user', message);
    input.value = '';
    
    // Show typing indicator
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chat-message assistant typing';
    typingDiv.innerHTML = `
        <div class="message-avatar">🤖</div>
        <div class="message-content">
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        </div>
    `;
    document.getElementById('chatMessages').appendChild(typingDiv);
    scrollChatToBottom();
    
    const systemPrompt = `You are a friendly and knowledgeable cooking assistant. You help with:
- Cooking techniques and tips
- Recipe suggestions and modifications
- Food safety and storage
- Kitchen equipment recommendations
- Ingredient information
- Wine and food pairings
Keep responses concise but helpful. Use a warm, encouraging tone.`;
    
    try {
        const response = await callAI(message, systemPrompt);
        
        // Remove typing indicator
        typingDiv.remove();
        
        if (response) {
            addChatMessage('assistant', response);
            chatHistory.push({ role: 'user', content: message });
            chatHistory.push({ role: 'assistant', content: response });
            saveChatHistory();
        }
    } catch (error) {
        typingDiv.remove();
        addChatMessage('assistant', `Sorry, I encountered an error: ${error.message}`);
    }
}

function addChatMessage(role, content) {
    const messagesDiv = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${role}`;
    
    const avatar = role === 'user' ? '👤' : '🤖';
    
    messageDiv.innerHTML = `
        <div class="message-avatar">${avatar}</div>
        <div class="message-content">${role === 'assistant' ? formatAIResponse(content) : escapeHtml(content)}</div>
    `;
    
    messagesDiv.appendChild(messageDiv);
    scrollChatToBottom();
}

function scrollChatToBottom() {
    const messagesDiv = document.getElementById('chatMessages');
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function askSuggestion(question) {
    document.getElementById('chatInput').value = question;
    sendChatMessage();
}

// ===== UTILITY FUNCTIONS =====
function formatAIResponse(text) {
    // Convert markdown-like formatting to HTML
    return text
        // Headers
        .replace(/^### (.*$)/gm, '<h5>$1</h5>')
        .replace(/^## (.*$)/gm, '<h4>$1</h4>')
        .replace(/^# (.*$)/gm, '<h3>$1</h3>')
        // Bold
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // Italic
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        // Lists
        .replace(/^\- (.*$)/gm, '<li>$1</li>')
        .replace(/^\d+\. (.*$)/gm, '<li>$1</li>')
        // Wrap consecutive li elements in ul
        .replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
        // Line breaks
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
