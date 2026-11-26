import dotenv from 'dotenv';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { analyzeArticleDeeply } from './server/aiService';
import { getLiveTechNews, startNewsBackgroundScheduler } from './server/newsService';
import type { NewsArticle } from './src/types/news';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'nikan-tech-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/news', async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const feed = await getLiveTechNews(forceRefresh);
      res.json(feed);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'خطای غیرمنتظره در دریافت اخبار';
      res.status(502).json({
        status: 'unavailable',
        lastUpdated: new Date().toISOString(),
        nextRefreshSeconds: 60,
        translationActive: false,
        reachableCount: 0,
        totalSources: 0,
        articles: [],
        sources: [],
        message: msg,
      });
    }
  });

  app.post('/api/ai/analyze', async (req, res) => {
    try {
      const body = req.body as { article?: Partial<NewsArticle>; question?: string } | undefined;
      const article = body?.article;
      if (!article || !article.id || !article.title || !article.source || !article.url || !article.publishedAt) {
        res.status(400).json({ error: 'اطلاعات مقاله برای تحلیل ناقص است.' });
        return;
      }

      const analysis = await analyzeArticleDeeply(
        {
          id: String(article.id),
          originalTitle: String(article.originalTitle || article.title),
          title: String(article.title),
          contentSnippet: String(article.contentSnippet || article.summary || article.title),
          source: String(article.source),
          publishedAt: String(article.publishedAt),
          url: String(article.url),
        },
        typeof body?.question === 'string' ? body.question : undefined,
      );

      res.json(analysis);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'تحلیل هوشمند در حال حاضر در دسترس نیست.';
      const statusCode = message.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(statusCode).json({ error: message });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NIKAN TECH server running at http://0.0.0.0:${PORT}`);
    startNewsBackgroundScheduler();
  });
}

startServer().catch((err) => {
  console.error('Failed to start NIKAN TECH server:', err);
  process.exit(1);
});
