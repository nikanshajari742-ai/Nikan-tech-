import { ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { NewsArticle } from '../types/news';
import { formatRelativePersianTime, getCategoryLabelFa } from '../utils/newsLogic';

interface BreakingTickerProps {
  articles: NewsArticle[];
  onSelectArticle: (article: NewsArticle) => void;
}

export function BreakingTicker({ articles, onSelectArticle }: BreakingTickerProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setIndex(0);
  }, [articles.length]);

  useEffect(() => {
    if (articles.length <= 1 || paused) {
      return;
    }
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % articles.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [articles.length, paused]);

  if (articles.length === 0) {
    return null;
  }

  const current = articles[index % articles.length];

  return (
    <section
      aria-label="نوار خبرهای فوری"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="border-b border-slate-200/80 dark:border-blue-500/15 bg-blue-50/70 dark:bg-[#0A1328]/90"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-sky-400 whitespace-nowrap shrink-0">
            <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>خبر فوری</span>
          </span>

          <span className="text-slate-300 dark:text-slate-700 shrink-0" aria-hidden="true">
            |
          </span>

          <div className="relative flex-1 min-w-0 overflow-hidden h-7 flex items-center">
            <AnimatePresence mode="wait">
              <motion.button
                key={current.id}
                type="button"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                onClick={() => onSelectArticle(current)}
                className="w-full text-right text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-sky-400 truncate transition-colors"
              >
                <span className="text-slate-500 dark:text-slate-400 ml-2">
                  <span>{getCategoryLabelFa(current.category)}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <bdi dir="ltr">{current.source}</bdi>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{formatRelativePersianTime(current.publishedAt)}</span>
                  <span className="mx-1.5" aria-hidden="true">—</span>
                </span>
                <bdi dir={current.language === 'en' && !current.isTranslated ? 'ltr' : 'rtl'}>
                  {current.title}
                </bdi>
              </motion.button>
            </AnimatePresence>
          </div>
        </div>

        {articles.length > 1 && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev - 1 + articles.length) % articles.length)}
              aria-label="خبر فوری قبلی"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % articles.length)}
              aria-label="خبر فوری بعدی"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
