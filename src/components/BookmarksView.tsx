import type { User } from 'firebase/auth';
import { ArrowUpLeft, Bookmark, Cloud, LogIn, Trash2 } from 'lucide-react';
import type { BookmarkItem } from '../types/news';
import { formatPersianDate, getCategoryLabelFa } from '../utils/newsLogic';
import { ResilientImage } from './ResilientImage';

interface BookmarksViewProps {
  bookmarks: BookmarkItem[];
  user: User | null;
  onOpenBookmark: (bookmark: BookmarkItem) => void;
  onRemoveBookmark: (id: string) => void;
  onSignIn: () => void;
  onGoToFeed: () => void;
}

export function BookmarksView({
  bookmarks,
  user,
  onOpenBookmark,
  onRemoveBookmark,
  onSignIn,
  onGoToFeed,
}: BookmarksViewProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-blue-500/15 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white">
            نشانک‌ها و مقالات ذخیره‌شده
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            {user
              ? `همگام‌سازی ابری فعال برای ${user.displayName || 'حساب کاربری شما'}`
              : 'نشانک‌ها به‌صورت محلی روی مرورگر شما ذخیره می‌شوند. برای همگام‌سازی ابری وارد حساب گوگل شوید.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Cloud className="w-4 h-4" aria-hidden="true" />
              <span>همگام‌سازی Firestore فعال</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>همگام‌سازی با گوگل</span>
            </button>
          )}
        </div>
      </div>

      {bookmarks.length === 0 ? (
        <div className="max-w-xl mx-auto rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-600/10 text-blue-600 dark:text-sky-400 flex items-center justify-center mx-auto">
            <Bookmark className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            هنوز خبری ذخیره نکرده‌اید
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            برای دسترسی سریع به تحلیل‌ها و اخبار مهم، روی آیکون نشانک در هر کارت خبری کلیک کنید.
          </p>
          <button
            type="button"
            onClick={onGoToFeed}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
          >
            مرور تازه‌ترین خبرها
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bookmarks.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-blue-500/20 glass-surface overflow-hidden"
            >
              <div>
                <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
                  <ResilientImage
                    src={item.imageUrl}
                    alt={item.title}
                    category={item.category}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 space-y-2.5">
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-semibold text-blue-600 dark:text-sky-400">
                      {getCategoryLabelFa(item.category)}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span>{item.source}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-950 dark:text-white leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                    {item.summary}
                  </p>
                  <div className="text-xs text-slate-400 tabular-nums pt-1">
                    انتشار: {formatPersianDate(item.publishedAt)}
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-slate-200/70 dark:border-blue-500/15 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenBookmark(item)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                >
                  <span>مشاهده خبر</span>
                  <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveBookmark(item.id)}
                  aria-label={`حذف نشانک ${item.title}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>حذف</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
