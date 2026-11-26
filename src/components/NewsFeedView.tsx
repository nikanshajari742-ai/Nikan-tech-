import { ArrowUpLeft, Bookmark, BookmarkCheck, RefreshCw, WifiOff } from 'lucide-react';
import { motion } from 'motion/react';
import type { CategoryFilter, NewsArticle, NewsFeedResponse } from '../types/news';
import {
  formatPersianDate,
  formatRelativePersianTime,
  getCategoryLabelFa,
  selectBreakingAndHero,
} from '../utils/newsLogic';
import { ResilientImage } from './ResilientImage';

interface NewsFeedViewProps {
  articles: NewsArticle[];
  bookmarkedIds: Set<string>;
  feedStatus: NewsFeedResponse['status'] | 'loading';
  statusMessage?: string;
  selectedCategory: CategoryFilter;
  searchQuery: string;
  onlyBreaking?: boolean;
  onSelectArticle: (article: NewsArticle) => void;
  onToggleBookmark: (article: NewsArticle) => void;
  onResetFilters: () => void;
  onRetryFeed: () => void;
  onOpenSources: () => void;
}

export function NewsFeedView({
  articles,
  bookmarkedIds,
  feedStatus,
  statusMessage,
  selectedCategory,
  searchQuery,
  onlyBreaking = false,
  onSelectArticle,
  onToggleBookmark,
  onResetFilters,
  onRetryFeed,
  onOpenSources,
}: NewsFeedViewProps) {
  if (feedStatus === 'loading' && articles.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8" aria-busy="true">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-slate-200 dark:border-blue-500/15 glass-surface p-6 animate-pulse">
          <div className="lg:col-span-7 space-y-4">
            <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-9 w-11/12 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-9 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-20 w-full rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="lg:col-span-5 aspect-video rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-slate-200 dark:border-blue-500/15 glass-surface p-4 space-y-3 animate-pulse"
            >
              <div className="aspect-[4/3] rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-36 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-6 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-12 w-full rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (feedStatus === 'unavailable' && articles.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-2xl border border-rose-500/30 glass-surface p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
            <WifiOff className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            ارتباط با سرویس‌های زنده خبری برقرار نشد
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg mx-auto">
            {statusMessage ||
              'پایگاه خبری نیکان تک هرگز خبر جعلی تولید نمی‌کند. در حال حاضر دریافت فیدهای RSS ممکن نیست.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onRetryFeed}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>تلاش مجدد برای دریافت اخبار</span>
            </button>
            <button
              type="button"
              onClick={onOpenSources}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#0D152B] dark:hover:bg-blue-950/60 text-slate-800 dark:text-slate-200 text-sm font-medium border border-slate-200 dark:border-blue-500/20 transition-colors"
            >
              بررسی وضعیت منابع
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (articles.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface p-8 text-center space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            خبری با این فیلتر پیدا نشد
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {searchQuery
              ? `نتیجه‌ای برای عبارت «${searchQuery}» در منابع زنده یافت نشد.`
              : 'در این بخش در حال حاضر خبر جدیدی ثبت نشده است.'}
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
          >
            نمایش همه خبرها
          </button>
        </div>
      </div>
    );
  }

  const showHeroLayout = !searchQuery.trim() && !onlyBreaking;
  const { hero, secondary, rest } = showHeroLayout
    ? selectBreakingAndHero(articles)
    : { hero: null, secondary: [], rest: articles };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* Section Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-200/80 dark:border-blue-500/15 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight">
            {onlyBreaking
              ? 'خبرهای فوری فناوری'
              : selectedCategory === 'all'
                ? 'پیشخوان تحریریه فناوری'
                : getCategoryLabelFa(selectedCategory)}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            گزارش‌های تاییدشده از منابع معتبر جهانی و فارسی با زمان‌بندی لحظه‌ای
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {articles.length.toLocaleString('fa-IR')} خبر فعال
        </div>
      </div>

      {/* Tier 1: Lead Story Hero */}
      {hero && (
        <motion.article
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-6 rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface p-5 sm:p-7 min-w-0"
        >
          <div className="lg:col-span-7 min-w-0 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span className="font-semibold text-blue-600 dark:text-sky-400">
                  {getCategoryLabelFa(hero.category)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{hero.source}</span>
                <span aria-hidden="true">·</span>
                <span>{formatRelativePersianTime(hero.publishedAt)}</span>
                <span aria-hidden="true">·</span>
                <span>{hero.readTimeMinutes.toLocaleString('fa-IR')} دقیقه مطالعه</span>
              </div>

              <h2
                onClick={() => onSelectArticle(hero)}
                dir={hero.language === 'en' && !hero.isTranslated ? 'ltr' : 'rtl'}
                className={`text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-950 dark:text-white leading-snug cursor-pointer hover:text-blue-600 dark:hover:text-sky-400 transition-colors ${
                  hero.language === 'en' && !hero.isTranslated ? 'text-left' : 'text-right'
                }`}
                style={{ textWrap: 'balance' }}
              >
                {hero.title}
              </h2>

              <p
                dir={hero.language === 'en' && !hero.isTranslated ? 'ltr' : 'rtl'}
                className={`text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl ${
                  hero.language === 'en' && !hero.isTranslated ? 'text-left' : 'text-right'
                }`}
              >
                {hero.summary}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-blue-500/15">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectArticle(hero)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>مطالعه و تحلیل عمیق</span>
                  <ArrowUpLeft className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBookmark(hero)}
                  aria-label={
                    bookmarkedIds.has(hero.id)
                      ? `حذف نشانک ${hero.title}`
                      : `ذخیره خبر ${hero.title}`
                  }
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    bookmarkedIds.has(hero.id)
                      ? 'bg-blue-600/10 border-blue-500/40 text-blue-600 dark:text-sky-400'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-[#0D152B] dark:hover:bg-blue-950/60 border-slate-200 dark:border-blue-500/20 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {bookmarkedIds.has(hero.id) ? (
                    <>
                      <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                      <span>ذخیره شد</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4" aria-hidden="true" />
                      <span>ذخیره</span>
                    </>
                  )}
                </button>
              </div>

              <time
                dateTime={hero.publishedAt}
                className="text-xs text-slate-500 dark:text-slate-400 tabular-nums"
              >
                {formatPersianDate(hero.publishedAt)}
              </time>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-xl overflow-hidden bg-slate-900 aspect-video lg:aspect-auto min-h-[240px]">
            <ResilientImage
              src={hero.imageUrl}
              alt={hero.title}
              category={hero.category}
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none"
            />
            <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between text-xs text-slate-200">
              <span>منبع: {hero.source}</span>
              <span dir="ltr" className="font-mono opacity-80">
                {hero.sourceDomain}
              </span>
            </div>
          </div>
        </motion.article>
      )}

      {/* Tier 2: Secondary Featured Trio */}
      {secondary.length > 0 && (
        <section aria-label="اخبار برگزیده" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {secondary.map((article, idx) => (
            <ArticleCard
              key={article.id}
              article={article}
              isBookmarked={bookmarkedIds.has(article.id)}
              index={idx}
              onSelect={onSelectArticle}
              onToggleBookmark={onToggleBookmark}
            />
          ))}
        </section>
      )}

      {/* Tier 3: Latest Dispatch Grid */}
      {rest.length > 0 && (
        <section aria-label="تازه‌ترین خبرها" className="space-y-5">
          {showHeroLayout && (
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              تازه‌ترین گزارش‌ها
            </h2>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {rest.map((article, idx) => (
              <ArticleCard
                key={article.id}
                article={article}
                isBookmarked={bookmarkedIds.has(article.id)}
                index={idx}
                onSelect={onSelectArticle}
                onToggleBookmark={onToggleBookmark}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ArticleCard({
  article,
  isBookmarked,
  index,
  onSelect,
  onToggleBookmark,
}: {
  article: NewsArticle;
  isBookmarked: boolean;
  index: number;
  onSelect: (article: NewsArticle) => void;
  onToggleBookmark: (article: NewsArticle) => void;
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.24) }}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface overflow-hidden hover:border-blue-500/50 transition-colors"
    >
      <div>
        <button
          type="button"
          onClick={() => onSelect(article)}
          className="w-full block relative aspect-[4/3] overflow-hidden bg-slate-900 text-right focus-visible:outline-none"
          aria-label={`باز کردن خبر ${article.title}`}
        >
          <ResilientImage
            src={article.imageUrl}
            alt={article.title}
            category={article.category}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none"
          />
          <span className="absolute bottom-2.5 right-3 text-xs text-slate-200 font-medium">
            {article.source}
          </span>
        </button>

        <div className="p-5 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="font-semibold text-blue-600 dark:text-sky-400">
              {getCategoryLabelFa(article.category)}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatRelativePersianTime(article.publishedAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readTimeMinutes.toLocaleString('fa-IR')} دقیقه</span>
          </div>

          <h3 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white leading-snug">
            <button
              type="button"
              onClick={() => onSelect(article)}
              dir={article.language === 'en' && !article.isTranslated ? 'ltr' : 'rtl'}
              className={`w-full hover:text-blue-600 dark:hover:text-sky-400 transition-colors line-clamp-2 ${
                article.language === 'en' && !article.isTranslated ? 'text-left' : 'text-right'
              }`}
            >
              {article.title}
            </button>
          </h3>

          <p
            dir={article.language === 'en' && !article.isTranslated ? 'ltr' : 'rtl'}
            className={`text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3 ${
              article.language === 'en' && !article.isTranslated ? 'text-left' : 'text-right'
            }`}
          >
            {article.summary}
          </p>
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-slate-200/70 dark:border-blue-500/15 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelect(article)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
        >
          <span>جزئیات خبر</span>
          <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onToggleBookmark(article)}
          aria-label={
            isBookmarked ? `حذف نشانک ${article.title}` : `ذخیره خبر ${article.title}`
          }
          className={`p-2 rounded-lg transition-colors ${
            isBookmarked
              ? 'text-blue-600 dark:text-sky-400 bg-blue-600/10'
              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-blue-950/60'
          }`}
        >
          {isBookmarked ? (
            <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Bookmark className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </motion.article>
  );
}
