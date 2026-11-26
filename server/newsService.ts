import type { FeedSourceHealth, NewsArticle, NewsFeedResponse } from '../src/types/news';
import { translateArticlesBatch } from './aiService';
import { parseRssFeedXml, type FeedSourceConfig } from './newsParser';

export const FEED_SOURCES: FeedSourceConfig[] = [
  {
    name: '9to5Mac',
    url: 'https://9to5mac.com/feed/',
    domain: '9to5mac.com',
    category: 'apple',
    language: 'en',
  },
  {
    name: '9to5Google Samsung',
    url: 'https://9to5google.com/guides/samsung/feed/',
    domain: '9to5google.com',
    category: 'samsung',
    language: 'en',
  },
  {
    name: '9to5Google',
    url: 'https://9to5google.com/feed/',
    domain: '9to5google.com',
    category: 'google',
    language: 'en',
  },
  {
    name: 'TechCrunch AI',
    url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
    domain: 'techcrunch.com',
    category: 'ai',
    language: 'en',
  },
  {
    name: "Tom's Hardware",
    url: 'https://www.tomshardware.com/feeds/all',
    domain: 'tomshardware.com',
    category: 'processors',
    language: 'en',
  },
  {
    name: 'Windows Central',
    url: 'https://www.windowscentral.com/rss',
    domain: 'windowscentral.com',
    category: 'microsoft',
    language: 'en',
  },
  {
    name: 'Space.com',
    url: 'https://www.space.com/feeds/all',
    domain: 'space.com',
    category: 'gaming-space',
    language: 'en',
  },
  {
    name: 'PC Gamer',
    url: 'https://www.pcgamer.com/rss/',
    domain: 'pcgamer.com',
    category: 'gaming-space',
    language: 'en',
  },
  {
    name: 'The Verge AI',
    url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
    domain: 'theverge.com',
    category: 'ai',
    language: 'en',
  },
  {
    name: 'زومیت (Zoomit)',
    url: 'https://www.zoomit.ir/feed/',
    domain: 'zoomit.ir',
    category: 'google',
    language: 'fa',
  },
  {
    name: 'دیجیاتو (Digiato)',
    url: 'https://digiato.com/feed',
    domain: 'digiato.com',
    category: 'ai',
    language: 'fa',
  },
  {
    name: 'تکراتو (Techrato)',
    url: 'https://techrato.com/feed/',
    domain: 'techrato.com',
    category: 'gaming-space',
    language: 'fa',
  },
];

const CACHE_TTL_MS = 3 * 60 * 1000;
const REFRESH_INTERVAL_SECONDS = 180;

let cachedFeed: NewsFeedResponse | null = null;
let lastFetchTimestamp = 0;
let inFlightFetch: Promise<NewsFeedResponse> | null = null;

async function fetchSingleFeed(source: FeedSourceConfig): Promise<{
  health: FeedSourceHealth;
  articles: NewsArticle[];
}> {
  const startedAt = Date.now();
  try {
    const response = await fetch(source.url, {
      headers: {
        'User-Agent': 'NIKAN-TECH-NewsAggregator/1.0 (+https://nikantech.ir)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
      signal: AbortSignal.timeout(5000),
    });

    const latencyMs = Date.now() - startedAt;
    if (!response.ok) {
      return {
        health: {
          name: source.name,
          url: source.url,
          category: source.category,
          status: 'error',
          itemCount: 0,
          latencyMs,
          error: `HTTP ${response.status}`,
        },
        articles: [],
      };
    }

    const xml = await response.text();
    const parsed = parseRssFeedXml(xml, source);

    return {
      health: {
        name: source.name,
        url: source.url,
        category: source.category,
        status: parsed.length > 0 ? 'ok' : 'error',
        itemCount: parsed.length,
        latencyMs,
        error: parsed.length === 0 ? 'خروجی RSS خالی بود' : undefined,
      },
      articles: parsed,
    };
  } catch (err) {
    return {
      health: {
        name: source.name,
        url: source.url,
        category: source.category,
        status: 'error',
        itemCount: 0,
        latencyMs: Date.now() - startedAt,
        error: err instanceof Error ? err.message : 'خطا در اتصال',
      },
      articles: [],
    };
  }
}

export async function getLiveTechNews(forceRefresh: boolean = false): Promise<NewsFeedResponse> {
  const now = Date.now();
  if (!forceRefresh && cachedFeed && now - lastFetchTimestamp < CACHE_TTL_MS) {
    return {
      ...cachedFeed,
      nextRefreshSeconds: Math.max(10, Math.ceil((CACHE_TTL_MS - (now - lastFetchTimestamp)) / 1000)),
    };
  }

  if (inFlightFetch) {
    return inFlightFetch;
  }

  inFlightFetch = (async () => {
    try {
      const results = await Promise.all(FEED_SOURCES.map((source) => fetchSingleFeed(source)));
      const sources = results.map((r) => r.health);
      const reachableCount = sources.filter((s) => s.status === 'ok').length;

      const dedupMap = new Map<string, NewsArticle>();
      for (const result of results) {
        for (const article of result.articles) {
          const key = article.url.toLowerCase();
          if (!dedupMap.has(key)) {
            dedupMap.set(key, article);
          }
        }
      }

      const sorted = Array.from(dedupMap.values())
        .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
        .slice(0, 60);

      // Apply any already-cached translations immediately, and enrich untranslated items in background
      let status: NewsFeedResponse['status'] = 'live';
      let message: string | undefined;

      if (reachableCount === 0 || sorted.length === 0) {
        status = 'unavailable';
        message =
          'اتصال به سرویس‌های زنده خبری (RSS) در این لحظه برقرار نیست. لطفاً اتصال شبکه را بررسی کرده و دوباره تلاش کنید.';
      } else if (reachableCount < FEED_SOURCES.length) {
        status = 'degraded';
        message = `${reachableCount} از ${FEED_SOURCES.length} منبع خبری زنده متصل است.`;
      }

      const response: NewsFeedResponse = {
        status,
        lastUpdated: new Date().toISOString(),
        nextRefreshSeconds: REFRESH_INTERVAL_SECONDS,
        translationActive: sorted.some((a) => a.isTranslated),
        reachableCount,
        totalSources: FEED_SOURCES.length,
        articles: sorted,
        sources,
        message,
      };

      cachedFeed = response;
      lastFetchTimestamp = Date.now();

      // Background Persian enrichment without blocking response
      void translateArticlesBatch(sorted).then(({ articles: enriched, translationActive }) => {
        if (cachedFeed && translationActive) {
          cachedFeed = {
            ...cachedFeed,
            articles: enriched,
            translationActive,
          };
        }
      });

      return response;
    } finally {
      inFlightFetch = null;
    }
  })();

  return inFlightFetch;
}

let refreshTimer: NodeJS.Timeout | null = null;

export function startNewsBackgroundScheduler(): void {
  if (refreshTimer) {
    return;
  }
  void getLiveTechNews(true);
  refreshTimer = setInterval(() => {
    void getLiveTechNews(true);
  }, 4 * 60 * 1000);
  refreshTimer.unref();
}
