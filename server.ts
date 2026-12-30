import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

// Shared server-side Gemini client
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// High-thinking Fight Coach & Matchup Strategist endpoint
app.post('/api/coach', async (req, res) => {
  try {
    const { playerName, partnerName, opponentName, question, duoName } = req.body as {
      playerName?: string;
      partnerName?: string;
      opponentName?: string;
      question?: string;
      duoName?: string;
    };

    if (!playerName || !opponentName) {
      res.status(400).json({ error: 'Please select both a fighter and an opponent.' });
      return;
    }

    const ai = getGeminiClient();
    const userPrompt = [
      `Matchup: ${playerName} (with Duo partner ${partnerName || 'None'} — Duo move: ${duoName || 'All-Star Tag Burst'}) vs ${opponentName}.`,
      `Player question: ${question?.trim() || 'Give me a tight, winning game plan, combo timing advice, counter tips, and when to trigger my Ultimate and Duo Attack.'}`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are the Creator Battle 3D Arena Coach. Provide crisp, tactical, actionable fighting game strategy tailored to the matchup. Structure your answer with 3 short bullet points: Opening Plan, Countering the Opponent, and Ultimate/Duo Timing. Keep it under 180 words, upbeat, and completely focused on in-game mechanics.',
      input: userPrompt,
      generation_config: {
        thinking_level: 'high',
      },
      store: false,
    });

    const advice = interaction.output_text?.trim();
    if (!advice) {
      res.status(502).json({ error: 'The Fight Coach returned an empty response. Please try again.' });
      return;
    }

    res.json({ advice, modelUsed: 'gemini-helium' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reach Fight Coach right now.';
    const status = message.includes('GEMINI_API_KEY') ? 500 : 502;
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Creator Battle 3D server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
