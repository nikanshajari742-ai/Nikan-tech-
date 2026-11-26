import test from 'node:test';
import assert from 'node:assert/strict';
import type { NewsArticle } from '../types/news';
import {
  classifyArticleCategory,
  filterArticles,
  formatPersianDate,
  formatRelativePersianTime,
  sanitizeImageUrl,
  selectBreakingAndHero,
} from './newsLogic';

const sampleArticles: NewsArticle[] = [
  {
    id: 'art_1',
    title: 'اپل تراشه M5 را با معماری جدید معرفی کرد',
    originalTitle: 'Apple unveils M5 silicon',
    summary: 'جزئیات کامل پردازنده جدید اپل در مک‌بوک پرو',
    originalSummary: 'Full details on new MacBook Pro chip',
    contentSnippet: 'Full details on new MacBook Pro chip',
    url: 'https://9to5mac.com/1',
    source: '9to5Mac',
    sourceDomain: '9to5mac.com',
    category: 'apple',
    imageUrl: 'https://9to5mac.com/img1.jpg',
    publishedAt: '2026-11-26T10:00:00.000Z',
    isTranslated: true,
    isBreaking: true,
    readTimeMinutes: 4,
    language: 'en',
  },
  {
    id: 'art_2',
    title: 'نسل جدید گلکسی AI در One UI',
    originalTitle: 'Samsung One UI Galaxy AI update',
    summary: 'قابلیت‌های جدید هوش مصنوعی سامسونگ',
    originalSummary: 'New Samsung AI capabilities',
    contentSnippet: 'New Samsung AI capabilities',
    url: 'https://example.com/2',
    source: '9to5Google',
    sourceDomain: '9to5google.com',
    category: 'samsung',
    imageUrl: 'https://example.com/img2.jpg',
    publishedAt: '2026-11-26T08:00:00.000Z',
    isTranslated: true,
    isBreaking: false,
    readTimeMinutes: 3,
    language: 'en',
  },
];

test('classifyArticleCategory maps keywords accurately', () => {
  assert.equal(classifyArticleCategory('iPhone 18 Pro camera test', 'iOS update', 'google'), 'apple');
  assert.equal(classifyArticleCategory('Samsung Galaxy S26 One UI', 'Galaxy AI', 'google'), 'samsung');
  assert.equal(classifyArticleCategory('Snapdragon 8 Elite Gen 2 benchmark', 'Qualcomm chip', 'google'), 'processors');
  assert.equal(classifyArticleCategory('OpenAI launches reasoning model', 'LLM update', 'google'), 'ai');
  assert.equal(classifyArticleCategory('Windows 12 Copilot features', 'Microsoft Surface', 'google'), 'microsoft');
  assert.equal(classifyArticleCategory('SpaceX Starship orbital launch', 'NASA mission', 'google'), 'gaming-space');
  assert.equal(
    classifyArticleCategory(
      'Save $1300 on RTX 5090 Lenovo Legion gaming laptop',
      'Unlike an Apple MacBook or iPad, this GPU powerhouse...',
      'processors',
    ),
    'processors',
  );
});

test('filterArticles filters by category, search query, and bookmarks', () => {
  assert.equal(filterArticles(sampleArticles, { category: 'apple', query: '' }).length, 1);
  assert.equal(filterArticles(sampleArticles, { category: 'all', query: 'Galaxy AI' }).length, 1);
  assert.equal(filterArticles(sampleArticles, { category: 'all', query: 'nonexistent' }).length, 0);
  assert.equal(
    filterArticles(sampleArticles, {
      category: 'all',
      query: '',
      bookmarkedIds: new Set(['art_2']),
      onlyBookmarked: true,
    })[0]?.id,
    'art_2',
  );
});

test('selectBreakingAndHero selects hero and secondary items cleanly', () => {
  const layout = selectBreakingAndHero(sampleArticles);
  assert.equal(layout.hero?.id, 'art_1');
  assert.equal(layout.secondary.length, 1);
  assert.equal(layout.breaking.length, 1);
});

test('sanitizeImageUrl falls back for unsafe or empty URLs', () => {
  assert.equal(sanitizeImageUrl('', 'processors'), '/src/assets/images/nikan_hero_silicon_1795690462758.jpg');
  assert.equal(sanitizeImageUrl('javascript:alert(1)', 'apple'), '/src/assets/images/nikan_mobile_device_1795690462610.jpg');
  assert.equal(sanitizeImageUrl('https://cdn.example.com/pic.jpg', 'ai'), 'https://cdn.example.com/pic.jpg');
});

test('Persian date and relative time formatting return readable strings', () => {
  const now = new Date('2026-11-26T10:30:00.000Z').getTime();
  const rel = formatRelativePersianTime('2026-11-26T10:00:00.000Z', now);
  assert.ok(rel.includes('دقیقه پیش'));
  const full = formatPersianDate('2026-11-26T10:00:00.000Z');
  assert.ok(full.length > 5);
});
