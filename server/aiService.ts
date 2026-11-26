import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AiAnalysisResult, NewsArticle } from '../src/types/news';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface TranslatedCopy {
  titleFa: string;
  summaryFa: string;
}

const translationCache = new Map<string, TranslatedCopy>();
const analysisCache = new Map<string, AiAnalysisResult>();

export async function translateArticlesBatch(
  articles: NewsArticle[],
): Promise<{ articles: NewsArticle[]; translationActive: boolean }> {
  const ai = getAiClient();
  if (!ai) {
    return { articles, translationActive: false };
  }

  const untranslated = articles
    .filter((a) => a.language === 'en' && !translationCache.has(a.id))
    .slice(0, 24);

  if (untranslated.length > 0) {
    try {
      const payload = untranslated.map((a) => ({
        id: a.id,
        title: a.originalTitle,
        summary: a.originalSummary,
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate the following technology news headlines and short summaries into fluent, journalistic Persian (Farsi). Preserve official brand and product names (Apple, iPhone, Samsung Galaxy, One UI, Google, Android, OpenAI, Snapdragon, Microsoft, Windows, SpaceX) clearly where natural. Return JSON array matching input IDs.\n\n${JSON.stringify(payload)}`,
        config: {
          systemInstruction:
            'You are a senior Persian technology journalist at NIKAN TECH. Produce concise, accurate, natural Persian headlines and 1-2 sentence summaries without exaggeration or invented facts.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                titleFa: { type: Type.STRING },
                summaryFa: { type: Type.STRING },
              },
              required: ['id', 'titleFa', 'summaryFa'],
            },
          },
        },
      });

      const raw = (response.text ?? '[]').trim();
      const parsed = JSON.parse(raw) as Array<{ id: string; titleFa: string; summaryFa: string }>;
      for (const item of parsed) {
        if (item.id && item.titleFa) {
          translationCache.set(item.id, {
            titleFa: item.titleFa.trim(),
            summaryFa: (item.summaryFa ?? '').trim(),
          });
        }
      }
    } catch (error) {
      console.error('Batch translation error:', error instanceof Error ? error.message : String(error));
    }
  }

  let anyTranslated = false;
  const enriched = articles.map((article) => {
    if (article.language === 'fa') {
      anyTranslated = true;
      return article;
    }
    const cached = translationCache.get(article.id);
    if (!cached) {
      return article;
    }
    anyTranslated = true;
    return {
      ...article,
      title: cached.titleFa,
      summary: cached.summaryFa || article.summary,
      isTranslated: true,
    };
  });

  return { articles: enriched, translationActive: anyTranslated };
}

export async function analyzeArticleDeeply(
  article: Pick<NewsArticle, 'id' | 'originalTitle' | 'title' | 'contentSnippet' | 'source' | 'publishedAt' | 'url'>,
  question?: string,
): Promise<AiAnalysisResult> {
  const ai = getAiClient();
  if (!ai) {
    throw new Error('کلید سرویس هوشمند GEMINI_API_KEY در سرور تنظیم نشده است.');
  }

  const normalizedQuestion = (question ?? '').trim();
  const cacheKey = `${article.id}|${normalizedQuestion}`;
  const cached = analysisCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const prompt = [
    `Source: ${article.source}`,
    `Published At: ${article.publishedAt}`,
    `Original Title: ${article.originalTitle || article.title}`,
    `Excerpt: ${article.contentSnippet}`,
    normalizedQuestion
      ? `Reader's complex technical question about this news: ${normalizedQuestion}`
      : 'Provide a rigorous Persian technical and market analysis of this verified news item.',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are the Chief Technology Analyst at NIKAN TECH. Analyze ONLY the verified facts present in the provided news excerpt and well-established public engineering context. Never invent fake news facts, fake quotes, or fabricated specifications. Write exclusively in eloquent, authoritative Persian (Farsi).',
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          persianHeadline: { type: Type.STRING },
          executiveSummary: { type: Type.STRING },
          keyInsights: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          technicalImpact: { type: Type.STRING },
          marketContext: { type: Type.STRING },
        },
        required: ['persianHeadline', 'executiveSummary', 'keyInsights', 'technicalImpact', 'marketContext'],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('پاسخی از مدل تحلیل‌گر دریافت نشد.');
  }

  const parsed = JSON.parse(text) as {
    persianHeadline: string;
    executiveSummary: string;
    keyInsights: string[];
    technicalImpact: string;
    marketContext: string;
  };

  const result: AiAnalysisResult = {
    articleId: article.id,
    persianHeadline: parsed.persianHeadline,
    executiveSummary: parsed.executiveSummary,
    keyInsights: Array.isArray(parsed.keyInsights) ? parsed.keyInsights.slice(0, 5) : [],
    technicalImpact: parsed.technicalImpact,
    marketContext: parsed.marketContext,
    model: 'gemini-4-hydrogen',
    analyzedAt: new Date().toISOString(),
  };

  analysisCache.set(cacheKey, result);
  return result;
}
