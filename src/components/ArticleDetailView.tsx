import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BrainCircuit,
  ExternalLink,
  Languages,
  Send,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type { AiAnalysisResult, NewsArticle } from '../types/news';
import {
  formatPersianDate,
  formatRelativePersianTime,
  getCategoryLabelFa,
} from '../utils/newsLogic';
import { ResilientImage } from './ResilientImage';

interface ArticleDetailViewProps {
  article: NewsArticle;
  relatedArticles: NewsArticle[];
  isBookmarked: boolean;
  onBack: () => void;
  onSelectArticle: (article: NewsArticle) => void;
  onToggleBookmark: (article: NewsArticle) => void;
}

export function ArticleDetailView({
  article,
  relatedArticles,
  isBookmarked,
  onBack,
  onSelectArticle,
  onToggleBookmark,
}: ArticleDetailViewProps) {
  const [showOriginal, setShowOriginal] = useState(false);
  const [question, setQuestion] = useState('');
  const [analysis, setAnalysis] = useState<AiAnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const runDeepAnalysis = async (customQuestion?: string) => {
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          article,
          question: customQuestion?.trim() || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'امکان دریافت تحلیل در این لحظه وجود ندارد.');
      }
      setAnalysis(data as AiAnalysisResult);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'خطا در برقراری ارتباط با سرویس تحلیلگر.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8"
    >
      {/* Back navigation & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-slate-100 hover:bg-slate-200 dark:bg-[#0D152B] dark:hover:bg-blue-950/60 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-blue-500/20 transition-colors"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
          <span>بازگشت به فهرست اخبار</span>
        </button>

        <div className="flex items-center gap-2">
          {article.originalTitle && article.originalTitle !== article.title && (
            <button
              type="button"
              onClick={() => setShowOriginal((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-slate-100 hover:bg-slate-200 dark:bg-[#0D152B] dark:hover:bg-blue-950/60 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-blue-500/20 transition-colors"
            >
              <Languages className="w-4 h-4 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              <span>{showOriginal ? 'نمایش متن فارسی' : 'نمایش متن اصلی'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleBookmark(article)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${
              isBookmarked
                ? 'bg-blue-600/10 border-blue-500/40 text-blue-600 dark:text-sky-400'
                : 'bg-slate-100 hover:bg-slate-200 dark:bg-[#0D152B] dark:hover:bg-blue-950/60 border-slate-200 dark:border-blue-500/20 text-slate-800 dark:text-slate-200'
            }`}
          >
            {isBookmarked ? (
              <>
                <BookmarkCheck className="w-4 h-4" aria-hidden="true" />
                <span>ذخیره شده در نشانک‌ها</span>
              </>
            ) : (
              <>
                <Bookmark className="w-4 h-4" aria-hidden="true" />
                <span>ذخیره در نشانک‌ها</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Article Body */}
      <article className="rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface overflow-hidden">
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="font-semibold text-blue-600 dark:text-sky-400">
              {getCategoryLabelFa(article.category)}
            </span>
            <span aria-hidden="true">·</span>
            <span>منبع: {article.source}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.publishedAt}>{formatPersianDate(article.publishedAt)}</time>
            <span aria-hidden="true">·</span>
            <span>{formatRelativePersianTime(article.publishedAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readTimeMinutes.toLocaleString('fa-IR')} دقیقه مطالعه</span>
          </div>

          <h1
            dir={showOriginal || (article.language === 'en' && !article.isTranslated) ? 'ltr' : 'rtl'}
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-950 dark:text-white leading-snug"
            style={{ textWrap: 'balance' }}
          >
            {showOriginal ? article.originalTitle : article.title}
          </h1>

          <div className="rounded-xl overflow-hidden bg-slate-900 aspect-video relative">
            <ResilientImage
              src={article.imageUrl}
              alt={article.title}
              category={article.category}
              className="w-full h-full object-cover"
            />
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            تصویر و گزارش اصلی منتشرشده توسط {article.source} ({article.sourceDomain})
          </p>

          <div
            dir={showOriginal || (article.language === 'en' && !article.isTranslated) ? 'ltr' : 'rtl'}
            className="prose prose-slate dark:prose-invert max-w-2xl space-y-4 text-base sm:text-lg leading-loose text-slate-700 dark:text-slate-200"
          >
            <p className="font-medium">
              {showOriginal ? article.originalSummary : article.summary}
            </p>
            {article.contentSnippet &&
              article.contentSnippet !== article.originalSummary &&
              article.contentSnippet !== article.summary && (
                <p dir="ltr" className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed pt-2 border-t border-slate-200/70 dark:border-blue-500/15">
                  {article.contentSnippet}
                </p>
              )}
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-blue-500/15 flex flex-wrap items-center justify-between gap-4">
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              <span>مشاهده خبر کامل در {article.source}</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => runDeepAnalysis()}
              disabled={analyzing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-950/80 dark:hover:bg-blue-900/80 text-white dark:text-sky-300 border border-slate-700 dark:border-sky-400/30 text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <BrainCircuit className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <span>{analyzing ? 'در حال استدلال و تحلیل عمیق...' : 'تحلیل فنی عمیق با هوش مصنوعی'}</span>
            </button>
          </div>
        </div>
      </article>

      {/* High-Thinking AI Deep Analysis Panel */}
      <section
        aria-label="تحلیل عمیق فنی"
        className="rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <BrainCircuit className="w-5 h-5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">
              تحلیل و ترجمه تخصصی NIKAN TECH
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            تحلیل چندمرحله‌ای مبتنی بر داده‌های واقعی خبر
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runDeepAnalysis(question);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <label htmlFor="deep-question-input" className="sr-only">
            پرسش تخصصی درباره این خبر
          </label>
          <input
            id="deep-question-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="سوال تخصصی بپرسید (مثلاً: تاثیر این فناوری بر رقابت با اپل و مصرف انرژی چیست؟)"
            className="flex-1 px-4 py-2.5 rounded-xl text-sm bg-slate-100/90 dark:bg-[#0D152B] text-slate-900 dark:text-slate-100 placeholder:text-slate-500 border border-slate-200 dark:border-blue-500/20 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={analyzing}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{analyzing ? 'در حال پردازش...' : 'اجرای تحلیل عمیق'}</span>
          </button>
        </form>

        {analyzing && (
          <div className="space-y-3 pt-2 animate-pulse" aria-live="polite">
            <div className="h-5 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-16 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-24 w-full rounded bg-slate-200 dark:bg-slate-800" />
          </div>
        )}

        {analysisError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300"
          >
            {analysisError}
          </div>
        )}

        {analysis && !analyzing && (
          <div className="space-y-5 pt-2 border-t border-slate-200/70 dark:border-blue-500/15">
            <div>
              <h3 className="text-lg font-bold text-slate-950 dark:text-white mb-2">
                {analysis.persianHeadline}
              </h3>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                {analysis.executiveSummary}
              </p>
            </div>

            {analysis.keyInsights.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-blue-600 dark:text-sky-400">
                  نکات کلیدی فنی و اجرایی
                </h4>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pr-5">
                  {analysis.keyInsights.map((insight, i) => (
                    <li key={i} className="leading-relaxed">
                      {insight}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-blue-500/15 bg-slate-50/70 dark:bg-[#0D152B]/70 p-4 space-y-1.5">
                <h4 className="text-xs font-bold text-blue-600 dark:text-sky-400">
                  تحلیل معماری و تاثیر فنی
                </h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {analysis.technicalImpact}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-blue-500/15 bg-slate-50/70 dark:bg-[#0D152B]/70 p-4 space-y-1.5">
                <h4 className="text-xs font-bold text-blue-600 dark:text-sky-400">
                  چشم‌انداز بازار و رقابت
                </h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {analysis.marketContext}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Related Stories */}
      {relatedArticles.length > 0 && (
        <section aria-label="اخبار مرتبط" className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            اخبار مرتبط در {getCategoryLabelFa(article.category)}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedArticles.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectArticle(rel)}
                className="text-right rounded-xl border border-slate-200 dark:border-blue-500/20 glass-surface p-4 hover:border-blue-500/50 transition-colors space-y-2"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {rel.source} · {formatRelativePersianTime(rel.publishedAt)}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                  {rel.title}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}
