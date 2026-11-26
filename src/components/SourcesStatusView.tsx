import { CheckCircle2, ExternalLink, RefreshCw, XCircle } from 'lucide-react';
import type { FeedSourceHealth, NewsFeedResponse } from '../types/news';
import { formatPersianDate, getCategoryLabelFa } from '../utils/newsLogic';

interface SourcesStatusViewProps {
  sources: FeedSourceHealth[];
  feedStatus: NewsFeedResponse['status'] | 'loading';
  lastUpdated: string;
  translationActive: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function SourcesStatusView({
  sources,
  feedStatus,
  lastUpdated,
  translationActive,
  isRefreshing,
  onRefresh,
}: SourcesStatusViewProps) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-blue-500/15 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
            وضعیت زنده منابع خبری و فیدهای RSS
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            تمام اخبار مستقیماً از منابع رسمی فناوری دریافت می‌شوند و هیچ خبر ساختگی تولید نمی‌شود.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>بررسی مجدد منابع</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface p-5 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">وضعیت کلی شبکه</div>
          <div className="text-base font-bold text-slate-900 dark:text-white">
            {feedStatus === 'live' && 'متصل و پایدار'}
            {feedStatus === 'degraded' && 'اتصال نسبی'}
            {feedStatus === 'unavailable' && 'قطع ارتباط'}
            {feedStatus === 'loading' && 'در حال بررسی'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface p-5 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">آخرین همگام‌سازی</div>
          <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
            {lastUpdated ? formatPersianDate(lastUpdated) : 'در انتظار دریافت'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface p-5 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">موتور ترجمه فارسی</div>
          <div className="text-base font-bold text-slate-900 dark:text-white">
            {translationActive ? 'فعال (ترجمه لحظه‌ای)' : 'نمایش زبان اصلی منبع'}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-blue-500/15 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3.5 px-4 font-semibold">رسانه / منبع</th>
                <th className="py-3.5 px-4 font-semibold">حوزه تخصصی</th>
                <th className="py-3.5 px-4 font-semibold">وضعیت اتصال</th>
                <th className="py-3.5 px-4 font-semibold">تعداد خبر</th>
                <th className="py-3.5 px-4 font-semibold">تاخیر</th>
                <th className="py-3.5 px-4 font-semibold">فید</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-blue-500/10">
              {sources.map((src) => (
                <tr key={src.url} className="hover:bg-slate-50/70 dark:hover:bg-blue-950/20">
                  <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                    {src.name}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                    {getCategoryLabelFa(src.category)}
                  </td>
                  <td className="py-3.5 px-4">
                    {src.status === 'ok' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>متصل</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        <span>{src.error || 'خطا'}</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums font-mono text-slate-700 dark:text-slate-300">
                    {src.itemCount.toLocaleString('fa-IR')}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums font-mono text-xs text-slate-500 dark:text-slate-400" dir="ltr">
                    {src.latencyMs} ms
                  </td>
                  <td className="py-3.5 px-4">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-sky-400 hover:underline"
                    >
                      <span>RSS</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
