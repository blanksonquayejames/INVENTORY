import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

// Port must be 3000 as per system requirements
const PORT = 3000;

// Lazy check/init of Gemini API key to prevent booting crashes
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey && apiKey !== 'MY_GEMINI_API_KEY' && apiKey.trim() !== '') {
  try {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    console.info('Server: Google Gen AI client successfully initialized.');
  } catch (err) {
    console.error('Server: Failed to load GoogleGenAI client:', err);
  }
} else {
  console.warn('Server: GEMINI_API_KEY is not defined or is placeholder. Using smart client-side fallback simulation for AI modules.');
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // --- API Endpoints ---
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', online: true, time: new Date().toISOString() });
  });

  // AI Sales Predictions Endpoint
  app.post('/api/ai/predict', async (req, res) => {
    try {
      const { salesHistory, inventoryCount, currentMonth } = req.body;

      if (!ai) {
        // Return structured smart mock if key is missing/placeholder
        return res.json({
          success: true,
          fallback: true,
          text: `### 📈 Enterprise AI Forecast & Analysis (Local Simulation)

**1. Revenue Projection for June 2026**
* Expected Monthly Sales: **$12,450.00** (growth of **14.2%** based on Coffee and Beverage category momentum).
* Confidence Index: **88%** (high historical density).

**2. Category Velocity & Cross-Selling Insights**
* **Beverages (Espresso, Matcha):** Highest transaction velocity. Customers frequently bundle Espresso Beans with Milk or Apparel dress shirts during early-afternoon hours.
* **Electronics:** Sound-canceling devices (earbuds) show a **22% demand increase** on Friday afternoons. Combine with desk protection sleeve bundles for a **15% lift in average basket value**.

**3. Actionable Smart Purchase Orders**
* Order **15 units** of *Matcha Green Tea Powder Kyoto* (current stock is 8, which is under the set minimum).
* Re-order *Silicone Matte Protection Sleeve Pro* IMMEDIATELY. It is out of stock, losing approximately **$40/day** in premium accessory revenue.`,
          predictions: {
            estimatedGrowth: 14.2,
            projectedRevenue: 12450.00,
            recommendedRestock: ['BEV-MTC-002', 'TEC-CS-303'],
          }
        });
      }

      // If AI exists, prompt Gemini 3.5 Flash for high-quality professional forecast
      const prompt = `Analyze this sales and inventory state for a commercial POS system and provide an elegant corporate executive forecast summary in crisp Markdown format. Include projections, top categories, and recommended purchase action items based on current low/negative stocks.

Current Inventory Count: ${JSON.stringify(inventoryCount)}
Historical Sales Sample: ${JSON.stringify(salesHistory)}
Target Month: ${currentMonth || 'Next Month'}

Output format must include:
1. Short high-level revenue projection.
2. Cross-selling opportunities or Category product trends.
3. Recommended purchase orders for depleted / low products.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
      });

      return res.json({
        success: true,
        fallback: false,
        text: response.text,
      });
    } catch (error: any) {
      console.error('Server: AI prediction endpoint failure:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // AI-Powered Cross-Sell Suggestions Endpoint
  app.post('/api/ai/suggest', async (req, res) => {
    try {
      const { cartItems, availableProducts } = req.body;

      if (!ai) {
        // Simple client-side fallback suggestions
        let suggestedId = 'prod-2'; // Default Kyoto Matcha
        if (cartItems && cartItems.length > 0) {
          const firstCat = cartItems[0].product.category;
          if (firstCat === 'Beverages') {
            suggestedId = 'prod-12'; // Olive Oil or Pasta side
          } else if (firstCat === 'Apparel') {
            suggestedId = 'prod-7'; // Shirt matching jeans
          } else {
            suggestedId = 'prod-1'; // Espresso whole beans is universally popular
          }
        }
        return res.json({
          success: true,
          fallback: true,
          suggestedProductId: suggestedId,
          explanation: 'Standard corporate cross-sell pairing: Matches consumer basket context.'
        });
      }

      const prompt = `You are an AI sales assistant at a supermarket checkout terminal. Based on these items in the cashiers cart right now, recommend ONE highly complementary product from our available inventory. Explain why in maximum 2 short sentences. Return answer strictly in JSON matching the responseSchema.

Cart Items: ${JSON.stringify(cartItems)}
Available Products Checklist: ${JSON.stringify(availableProducts.map((p: any) => ({ id: p.id, name: p.name, category: p.category, price: p.price })))}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestedProductId: {
                type: Type.STRING,
                description: 'The exact ID of the recommended product from available product list.'
              },
              explanation: {
                type: Type.STRING,
                description: 'Elegant short cross-sale rationale explaining the recommendation.'
              },
            },
            required: ['suggestedProductId', 'explanation']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{}');
      return res.json({
        success: true,
        fallback: false,
        ...parsed,
      });
    } catch (err: any) {
      console.error('Server: Product suggestions endpoint failure:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });


  // --- Support both Vite development server and compiled static asset deployment ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.info('Server: Attached Vite middleware for live development asset compiling.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.info('Server: Serving pre-built high-performance static client build.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server successfully started. Listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
