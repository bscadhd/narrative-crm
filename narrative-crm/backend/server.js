import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fetch from 'node-fetch';

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Check if API key is configured
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ERROR: ANTHROPIC_API_KEY environment variable is not set!');
  console.error('Please create a .env file with: ANTHROPIC_API_KEY=your_key_here');
  process.exit(1);
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Generate narrative endpoint
app.post('/api/generate-narrative', async (req, res) => {
  try {
    const { customerName, company, industry, entriesText } = req.body;

    // Validate input
    if (!customerName || !entriesText) {
      return res.status(400).json({ 
        error: 'Missing required fields: customerName and entriesText' 
      });
    }

    // Call Claude API with secure API key
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are a relationship analyst for a CRM system. Generate a compelling, narrative-driven summary of the customer relationship based on interaction history. Focus on: relationship trajectory, key insights, emotional tone, value delivered, and future opportunities. Write in prose form (2-3 paragraphs), not bullet points. Be specific and reference actual events from the timeline.`,
        messages: [
          {
            role: 'user',
            content: `Generate a relationship narrative for:\n\nCustomer: ${customerName}\nCompany: ${company || 'Not specified'}\nIndustry: ${industry || 'Not specified'}\n\nInteraction History:\n${entriesText}`
          }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Claude API error:', errorData);
      return res.status(response.status).json({ 
        error: errorData.error?.message || 'Failed to generate narrative' 
      });
    }

    const data = await response.json();
    const narrative = data.content[0].text;

    res.json({ narrative });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ 
      error: 'Internal server error: ' + error.message 
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   Narrative CRM Backend Server         ║
║   Listening on http://localhost:${PORT} ║
╚════════════════════════════════════════╝
  `);
  console.log('✓ API Key configured');
  console.log('✓ Ready to process narrative requests');
});
