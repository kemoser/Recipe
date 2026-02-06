// Simple Express server to proxy AI API calls (avoids CORS issues)
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve static files with proper extensions
app.use(express.static(path.join(__dirname), {
    extensions: ['html', 'htm']
}));

// Explicit routes for HTML pages (fallback)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/ai', (req, res) => {
    res.sendFile(path.join(__dirname, 'ai.html'));
});

app.get('/search', (req, res) => {
    res.sendFile(path.join(__dirname, 'search.html'));
});

app.get('/pantry', (req, res) => {
    res.sendFile(path.join(__dirname, 'pantry.html'));
});

app.get('/my-recipes', (req, res) => {
    res.sendFile(path.join(__dirname, 'my-recipes.html'));
});

app.get('/meal-planner', (req, res) => {
    res.sendFile(path.join(__dirname, 'meal-planner.html'));
});

// Proxy endpoint for OpenAI
app.post('/api/openai', async (req, res) => {
    const { apiKey, messages, model, max_tokens } = req.body;
    
    if (!apiKey) {
        return res.status(400).json({ error: 'API key required' });
    }
    
    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model || 'gpt-3.5-turbo',
                messages: messages,
                temperature: 0.7,
                max_tokens: max_tokens || 2000
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            return res.status(response.status).json(data);
        }
        
        res.json(data);
    } catch (error) {
        console.error('OpenAI API Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Proxy endpoint for OpenAI Vision
app.post('/api/openai/vision', async (req, res) => {
    const { apiKey, messages, max_tokens } = req.body;
    
    if (!apiKey) {
        return res.status(400).json({ error: 'API key required' });
    }
    
    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-4-vision-preview',
                messages: messages,
                max_tokens: max_tokens || 1500
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            return res.status(response.status).json(data);
        }
        
        res.json(data);
    } catch (error) {
        console.error('OpenAI Vision API Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Proxy endpoint for Gemini
app.post('/api/gemini', async (req, res) => {
    const { apiKey, contents, generationConfig } = req.body;
    
    if (!apiKey) {
        return res.status(400).json({ error: 'API key required' });
    }
    
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: contents,
                generationConfig: generationConfig || {
                    temperature: 0.7,
                    maxOutputTokens: 2000
                }
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            return res.status(response.status).json(data);
        }
        
        res.json(data);
    } catch (error) {
        console.error('Gemini API Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Proxy endpoint for Gemini Vision
app.post('/api/gemini/vision', async (req, res) => {
    const { apiKey, contents } = req.body;
    
    if (!apiKey) {
        return res.status(400).json({ error: 'API key required' });
    }
    
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-2.0-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ contents })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            return res.status(response.status).json(data);
        }
        
        res.json(data);
    } catch (error) {
        console.error('Gemini Vision API Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════╗
║                                                        ║
║   🍳 Recipe Finder Pro Server Running!                 ║
║                                                        ║
║   Open: http://localhost:${PORT}                         ║
║                                                        ║
║   AI features are now available                        ║
║   Press Ctrl+C to stop                                 ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
    `);
});
