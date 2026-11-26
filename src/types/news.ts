export type NewsCategory =
  | 'apple'
  | 'samsung'
  | 'google'
  | 'ai'
  | 'processors'
  | 'microsoft'
  | 'gaming-space';

export type CategoryFilter = 'all' | NewsCategory;

export interface CategoryMeta {
  id: CategoryFilter;
  labelFa: string;
  labelEn: string;
  shortDescFa: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  originalTitle: string;
  summary: string;
  originalSummary: string;
  contentSnippet: string;
  url: string;
  source: string;
  sourceDomain: string;
  category: NewsCategory;
  imageUrl: string;
  publishedAt: string;
  isTranslated: boolean;
  isBreaking: boolean;
  readTimeMinutes: number;
  language: 'fa' | 'en';
}

export interface FeedSourceHealth {
  name: string;
  url: string;
  category: NewsCategory;
  status: 'ok' | 'error';
  itemCount: number;
  latencyMs: number;
  error?: string;
}

export interface NewsFeedResponse {
  status: 'live' | 'degraded' | 'unavailable';
  lastUpdated: string;
  nextRefreshSeconds: number;
  translationActive: boolean;
  reachableCount: number;
  totalSources: number;
  articles: NewsArticle[];
  sources: FeedSourceHealth[];
  message?: string;
}

export interface AiAnalysisResult {
  articleId: string;
  persianHeadline: string;
  executiveSummary: string;
  keyInsights: string[];
  technicalImpact: string;
  marketContext: string;
  model: string;
  analyzedAt: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  originalTitle: string;
  summary: string;
  source: string;
  category: NewsCategory;
  url: string;
  imageUrl: string;
  publishedAt: string;
  savedAt: string;
}
