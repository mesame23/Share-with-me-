import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // AI Assistant Chat (Free Gemini Helium)
  app.post('/api/ai/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'خدمة الذكاء الاصطناعي غير مفعلة حالياً. يرجى التحقق من مفتاح GEMINI_API_KEY في الإعدادات.',
      });
      return;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const userContext = typeof req.body?.context === 'string' ? req.body.context.trim() : '';
    if (!message || message.length > 2000) {
      res.status(400).json({ error: 'يرجى إدخال رسالة صحيحة (حتى 2000 حرف).' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'أنت المساعد الذكي الفاخر لمنصة التواصل الاجتماعي Share with me. ' +
          'أجب دائماً باللغة العربية الراقية والواضحة والموجزة (أقل من 160 كلمة). ' +
          'تساعد المستخدمين في صياغة المنشورات الفاخرة، أفكار الفيديوهات القصيرة، تحسين السيرة الذاتية، ونصائح رفع نقاط XP والتأهل لشارة التوثيق. ' +
          (userContext ? `سياق المستخدم: ${userContext}` : ''),
        input: message,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim() || 'لم أتمكن من توليد إجابة الآن، حاول مرة أخرى.';
      res.json({ reply });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'حدث خطأ أثناء الاتصال بالذكاء الاصطناعي.';
      res.status(500).json({ error: msg });
    }
  });

  // AI Caption & Hashtag Generator for Posts / Reels / Stories
  app.post('/api/ai/caption', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'خدمة الذكاء الاصطناعي غير مفعلة حالياً. يرجى التحقق من مفتاح GEMINI_API_KEY في الإعدادات.',
      });
      return;
    }

    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    const type = req.body?.type === 'reel' ? 'فيديو قصير' : req.body?.type === 'story' ? 'حالة قصيرة' : 'منشور';
    if (!topic || topic.length > 500) {
      res.status(400).json({ error: 'يرجى كتابة فكرة أو عنوان المحتوى (حتى 500 حرف).' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'أنت كاتب محتوى إبداعي راقٍ لمنصة Share with me الفاخرة. اكتب نصاً عربياً جذاباً وفخماً دون مبالغة أو حشو، مع 3 هاشتاجات مناسبة في النهاية.',
        input: `اكتب نص ${type} مميز وجذاب باللغة العربية عن: ${topic}`,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      res.json({ caption: interaction.output_text?.trim() || '' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'تعذر توليد النص بالذكاء الاصطناعي.';
      res.status(500).json({ error: msg });
    }
  });

  // AI Verification Justification / Bio Polish
  app.post('/api/ai/polish', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'خدمة الذكاء الاصطناعي غير مفعلة حالياً. يرجى التحقق من مفتاح GEMINI_API_KEY في الإعدادات.',
      });
      return;
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const mode = req.body?.mode === 'verification' ? 'طلب توثيق حساب رسمي' : 'سيرة ذاتية فاخرة';
    if (!text || text.length > 1000) {
      res.status(400).json({ error: 'يرجى إدخال نص صحيح (حتى 1000 حرف).' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          `أعد صياغة النص التالي بأسلوب عربي احترافي ومقنع وراقٍ مناسب لـ ${mode} في منصة Share with me. أعد النص المصاغ فقط دون مقدمات.`,
        input: text,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      res.json({ result: interaction.output_text?.trim() || text });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'تعذر تحسين النص بالذكاء الاصطناعي.';
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Share with me server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
