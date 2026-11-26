import type { CategoryFilter, CategoryMeta, NewsArticle, NewsCategory } from '../types/news';

export const FALLBACK_CATEGORY_IMAGES: Record<NewsCategory, string> = {
  apple: '/src/assets/images/nikan_mobile_device_1795690462610.jpg',
  samsung: '/src/assets/images/nikan_mobile_device_1795690462610.jpg',
  google: '/src/assets/images/nikan_ai_neural_1795690462014.jpg',
  ai: '/src/assets/images/nikan_ai_neural_1795690462014.jpg',
  processors: '/src/assets/images/nikan_hero_silicon_1795690462758.jpg',
  microsoft: '/src/assets/images/nikan_hero_silicon_1795690462758.jpg',
  'gaming-space': '/src/assets/images/nikan_space_orbital_1795690464055.jpg',
};

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'all',
    labelFa: 'همه خبرها',
    labelEn: 'All',
    shortDescFa: 'تازه‌ترین رویدادهای دنیای فناوری',
  },
  {
    id: 'apple',
    labelFa: 'اپل',
    labelEn: 'Apple',
    shortDescFa: 'آیفون، آیپد، مک و iOS',
  },
  {
    id: 'samsung',
    labelFa: 'سامسونگ',
    labelEn: 'Samsung',
    shortDescFa: 'گلکسی، One UI و Galaxy AI',
  },
  {
    id: 'google',
    labelFa: 'گوگل و اندروید',
    labelEn: 'Google & Android',
    shortDescFa: 'پیکسل، اندروید و سرویس‌های گوگل',
  },
  {
    id: 'ai',
    labelFa: 'هوش مصنوعی و OpenAI',
    labelEn: 'OpenAI & AI',
    shortDescFa: 'مدل‌های زبانی، یادگیری ماشین و OpenAI',
  },
  {
    id: 'processors',
    labelFa: 'کوالکام و پردازنده‌ها',
    labelEn: 'Snapdragon & Silicon',
    shortDescFa: 'اسنپدراگون، نیمه‌هادی‌ها و تراشه‌ها',
  },
  {
    id: 'microsoft',
    labelFa: 'مایکروسافت و ویندوز',
    labelEn: 'Microsoft & Windows',
    shortDescFa: 'ویندوز، کوپایلت و اکوسیستم ابری',
  },
  {
    id: 'gaming-space',
    labelFa: 'بازی و فناوری فضایی',
    labelEn: 'Gaming & Space',
    shortDescFa: 'کنسول‌ها، بازی‌ها، اسپیس‌ایکس و نجوم',
  },
];

const CATEGORY_KEYWORDS: Record<NewsCategory, RegExp> = {
  apple: /\b(apple|iphone|ipad|macbook|imac|mac\s?os|ios|ipados|vision\s?pro|airpods|wwdc|tim\s?cook|اپل|آیفون|آیپد|مک‌بوک)\b/i,
  samsung: /\b(samsung|galaxy|one\s?ui|galaxy\s?ai|exynos|z\s?fold|z\s?flip|سامسونگ|گلکسی)\b/i,
  processors: /\b(qualcomm|snapdragon|chip|silicon|tsmc|semiconductor|nvidia|amd|intel|ryzen|rtx|gpu|cpu|npu|processor|dimensity|mediatek|پردازنده|اسنپدراگون|تراشه|کوالکام|انویدیا)\b/i,
  ai: /\b(openai|chatgpt|gpt-?4|gpt-?5|gemini|claude|anthropic|llm|artificial\s?intelligence|machine\s?learning|deepmind|neural|ai\s?model|sora|هوش\s?مصنوعی)\b/i,
  google: /\b(google|android|pixel|chrome|youtube|wear\s?os|play\s?store|alphabet|گوگل|اندروید|پیکسل)\b/i,
  microsoft: /\b(microsoft|windows|copilot|xbox|surface|azure|office|outlook|satya\s?nadella|مایکروسافت|ویندوز|ایکس‌باکس)\b/i,
  'gaming-space': /\b(nasa|spacex|starship|rocket|orbit|space|moon|mars|satellite|telescope|james\s?webb|playstation|ps5|nintendo|switch|steam|gaming|esports|unreal\s?engine|فناوری\s?فضایی|فضا|ناسا|بازی|پلی‌استیشن)\b/i,
};

export function classifyArticleCategory(
  title: string,
  description: string,
  fallbackCategory: NewsCategory,
): NewsCategory {
  const order: NewsCategory[] = [
    'apple',
    'samsung',
    'processors',
    'ai',
    'microsoft',
    'google',
    'gaming-space',
  ];

  // Match headline/title first for high precision
  for (const cat of order) {
    if (CATEGORY_KEYWORDS[cat].test(title)) {
      return cat;
    }
  }

  // Fallback to description snippet only if title has no category signal
  for (const cat of order) {
    if (CATEGORY_KEYWORDS[cat].test(description)) {
      return cat;
    }
  }

  return fallbackCategory;
}

export function getCategoryLabelFa(category: CategoryFilter): string {
  return CATEGORIES.find((c) => c.id === category)?.labelFa ?? 'فناوری';
}

export function sanitizeImageUrl(url: string | undefined, category: NewsCategory): string {
  if (!url) {
    return FALLBACK_CATEGORY_IMAGES[category];
  }
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  return FALLBACK_CATEGORY_IMAGES[category];
}

export function truncateText(text: string, maxLength: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  return `${clean.slice(0, Math.max(0, maxLength - 1)).trim()}…`;
}

export function estimateReadTimeMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.min(12, Math.ceil(words / 180) + 1));
}

export function filterArticles(
  articles: NewsArticle[],
  options: {
    category: CategoryFilter;
    query: string;
    bookmarkedIds?: Set<string>;
    onlyBookmarked?: boolean;
  },
): NewsArticle[] {
  const normalizedQuery = options.query.trim().toLowerCase();

  return articles.filter((article) => {
    if (options.onlyBookmarked && options.bookmarkedIds && !options.bookmarkedIds.has(article.id)) {
      return false;
    }
    if (options.category !== 'all' && article.category !== options.category) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const searchable = [
      article.title,
      article.originalTitle,
      article.summary,
      article.originalSummary,
      article.source,
      getCategoryLabelFa(article.category),
    ]
      .join(' ')
      .toLowerCase();

    return searchable.includes(normalizedQuery);
  });
}

export function selectBreakingAndHero(articles: NewsArticle[]): {
  breaking: NewsArticle[];
  hero: NewsArticle | null;
  secondary: NewsArticle[];
  rest: NewsArticle[];
} {
  if (articles.length === 0) {
    return { breaking: [], hero: null, secondary: [], rest: [] };
  }

  const breaking = articles.filter((a) => a.isBreaking).slice(0, 8);
  const effectiveBreaking = breaking.length > 0 ? breaking : articles.slice(0, 6);

  const hero = articles[0] ?? null;
  const secondary = articles.slice(1, 4);
  const rest = articles.slice(4);

  return {
    breaking: effectiveBreaking,
    hero,
    secondary,
    rest,
  };
}

export function formatPersianDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'تاریخ نامشخص';
  }
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export function formatRelativePersianTime(isoDate: string, nowMs: number = Date.now()): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'لحظاتی پیش';
  }
  const diffSeconds = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000));
  if (diffSeconds < 60) {
    return 'هم‌اکنون';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes.toLocaleString('fa-IR')} دقیقه پیش`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours.toLocaleString('fa-IR')} ساعت پیش`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays.toLocaleString('fa-IR')} روز پیش`;
  }
  return formatPersianDate(isoDate);
}
