import { XMLParser } from 'fast-xml-parser';
import crypto from 'node:crypto';
import type { NewsArticle, NewsCategory } from '../src/types/news';
import {
  classifyArticleCategory,
  estimateReadTimeMinutes,
  sanitizeImageUrl,
  truncateText,
} from '../src/utils/newsLogic';

export interface FeedSourceConfig {
  name: string;
  url: string;
  domain: string;
  category: NewsCategory;
  language: 'fa' | 'en';
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
  processEntities: true,
});

export function stripHtmlTags(html: string): string {
  return html
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, '’')
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/\s+/g, ' ')
    .replace(/\s*The post\s+.+?\s+appeared first on\s+.+$/i, '')
    .trim();
}

export function extractTextField(field: unknown): string {
  if (typeof field === 'string') {
    return field;
  }
  if (typeof field === 'number') {
    return String(field);
  }
  if (field && typeof field === 'object') {
    const obj = field as Record<string, unknown>;
    if (typeof obj['#text'] === 'string') {
      return obj['#text'];
    }
    if (typeof obj['@_href'] === 'string') {
      return obj['@_href'];
    }
  }
  return '';
}

export function extractImageFromItem(item: Record<string, unknown>, rawHtml: string): string | undefined {
  const mediaContent = item['media:content'];
  if (Array.isArray(mediaContent)) {
    for (const entry of mediaContent) {
      if (entry && typeof entry === 'object' && typeof (entry as Record<string, unknown>)['@_url'] === 'string') {
        return (entry as Record<string, unknown>)['@_url'] as string;
      }
    }
  } else if (mediaContent && typeof mediaContent === 'object') {
    const url = (mediaContent as Record<string, unknown>)['@_url'];
    if (typeof url === 'string') return url;
  }

  const mediaThumb = item['media:thumbnail'];
  if (mediaThumb && typeof mediaThumb === 'object') {
    const url = (mediaThumb as Record<string, unknown>)['@_url'];
    if (typeof url === 'string') return url;
  }

  const enclosure = item.enclosure;
  if (enclosure && typeof enclosure === 'object') {
    const url = (enclosure as Record<string, unknown>)['@_url'];
    const type = String((enclosure as Record<string, unknown>)['@_type'] ?? '');
    if (typeof url === 'string' && (type.startsWith('image/') || /\.(jpg|jpeg|png|webp)(\?|$)/i.test(url))) {
      return url;
    }
  }

  const imgMatch = rawHtml.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && imgMatch[1]) {
    return imgMatch[1];
  }

  return undefined;
}

export function extractLinkFromItem(item: Record<string, unknown>): string {
  const rawLink = item.link;
  if (typeof rawLink === 'string') {
    return rawLink.trim();
  }
  if (Array.isArray(rawLink)) {
    const alt = rawLink.find(
      (l) => l && typeof l === 'object' && (l as Record<string, unknown>)['@_rel'] === 'alternate',
    );
    const chosen = alt ?? rawLink[0];
    if (chosen && typeof chosen === 'object' && typeof (chosen as Record<string, unknown>)['@_href'] === 'string') {
      return String((chosen as Record<string, unknown>)['@_href']).trim();
    }
  }
  if (rawLink && typeof rawLink === 'object') {
    const href = (rawLink as Record<string, unknown>)['@_href'];
    if (typeof href === 'string') return href.trim();
  }
  return '';
}

export function buildArticleId(url: string, title: string): string {
  const hash = crypto.createHash('sha1').update(`${url}|${title}`).digest('hex').slice(0, 16);
  return `art_${hash}`;
}

export function parseRssFeedXml(xmlText: string, source: FeedSourceConfig, nowMs: number = Date.now()): NewsArticle[] {
  if (!xmlText || !xmlText.trim()) {
    return [];
  }

  const parsed = xmlParser.parse(xmlText) as Record<string, unknown>;
  let rawItems: Record<string, unknown>[] = [];

  const rssChannel = (parsed.rss as Record<string, unknown> | undefined)?.channel as Record<string, unknown> | undefined;
  if (rssChannel?.item) {
    rawItems = Array.isArray(rssChannel.item) ? rssChannel.item : [rssChannel.item as Record<string, unknown>];
  } else if (parsed.feed && typeof parsed.feed === 'object') {
    const entry = (parsed.feed as Record<string, unknown>).entry;
    if (entry) {
      rawItems = Array.isArray(entry) ? entry : [entry as Record<string, unknown>];
    }
  }

  const articles: NewsArticle[] = [];

  for (const item of rawItems.slice(0, 12)) {
    const rawTitle = stripHtmlTags(extractTextField(item.title));
    const link = extractLinkFromItem(item);
    if (!rawTitle || !link) {
      continue;
    }

    const rawDescHtml =
      extractTextField(item['content:encoded']) ||
      extractTextField(item.content) ||
      extractTextField(item.description) ||
      extractTextField(item.summary);

    const cleanDesc = stripHtmlTags(rawDescHtml);
    const rawDate =
      extractTextField(item.pubDate) ||
      extractTextField(item.published) ||
      extractTextField(item.updated) ||
      extractTextField(item['dc:date']);

    const parsedDate = rawDate ? new Date(rawDate) : new Date(nowMs);
    const isoDate = Number.isNaN(parsedDate.getTime()) ? new Date(nowMs).toISOString() : parsedDate.toISOString();

    const category = classifyArticleCategory(rawTitle, cleanDesc, source.category);
    const rawImage = extractImageFromItem(item, rawDescHtml);
    const imageUrl = sanitizeImageUrl(rawImage, category);
    const ageHours = Math.max(0, (nowMs - new Date(isoDate).getTime()) / (1000 * 60 * 60));

    articles.push({
      id: buildArticleId(link, rawTitle),
      title: rawTitle,
      originalTitle: rawTitle,
      summary: truncateText(cleanDesc || rawTitle, 240),
      originalSummary: truncateText(cleanDesc || rawTitle, 240),
      contentSnippet: truncateText(cleanDesc || rawTitle, 1100),
      url: link,
      source: source.name,
      sourceDomain: source.domain,
      category,
      imageUrl,
      publishedAt: isoDate,
      isTranslated: source.language === 'fa',
      isBreaking: ageHours <= 6,
      readTimeMinutes: estimateReadTimeMinutes(cleanDesc || rawTitle),
      language: source.language,
    });
  }

  return articles;
}
