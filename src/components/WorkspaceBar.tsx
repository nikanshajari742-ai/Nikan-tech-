import { Moon, RefreshCw, Search, Sun, Wifi, WifiOff, X } from 'lucide-react';
import type { CategoryFilter, NewsFeedResponse } from '../types/news';
import { CATEGORIES, formatRelativePersianTime } from '../utils/newsLogic';

interface WorkspaceBarProps {
  selectedCategory: CategoryFilter;
  searchQuery: string;
  theme: 'dark' | 'light';
  feedStatus: NewsFeedResponse['status'] | 'loading';
  reachableCount: number;
  totalSources: number;
  lastUpdated: string;
  isRefreshing: boolean;
  onSelectCategory: (cat: CategoryFilter) => void;
  onSearchChange: (value: string) => void;
  onToggleTheme: () => void;
  onRefresh: () => void;
}

export function WorkspaceBar({
  selectedCategory,
  searchQuery,
  theme,
  feedStatus,
  reachableCount,
  totalSources,
  lastUpdated,
  isRefreshing,
  onSelectCategory,
  onSearchChange,
  onToggleTheme,
  onRefresh,
}: WorkspaceBarProps) {
  return (
    <section
      aria-label="جستجو و فیلتر دسته‌بندی‌ها"
      className="w-full max-w-full overflow-hidden border-b border-slate-200/80 dark:border-blue-500/15 bg-white/70 dark:bg-[#070B18]/80"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-4 min-w-0">
        {/* Top utility row: Search + Status + Refresh + Theme */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
          <div className="relative flex-1 min-w-0 max-w-xl">
            <label htmlFor="nikan-search-input" className="sr-only">
              جستجو در خبرهای فناوری
            </label>
            <Search
              className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="nikan-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="جستجو در اخبار اپل، گلکسی، هوش مصنوعی، اسنپدراگون..."
              className="w-full pr-10 pl-10 py-2.5 rounded-xl text-sm bg-slate-100/90 dark:bg-[#0D152B] text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 border border-slate-200 dark:border-blue-500/20 focus:outline-none focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="پاک کردن عبارت جستجو"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3">
            {/* Connection status text */}
            <div
              data-testid="connection-status"
              className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums"
            >
              {feedStatus === 'unavailable' ? (
                <WifiOff className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
              ) : (
                <Wifi
                  className={`w-4 h-4 shrink-0 ${
                    feedStatus === 'degraded'
                      ? 'text-amber-500'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span>
                {feedStatus === 'loading' && 'در حال اتصال به منابع خبری...'}
                {feedStatus === 'live' &&
                  `اتصال زنده برقرار · ${reachableCount.toLocaleString('fa-IR')} منبع فعال`}
                {feedStatus === 'degraded' &&
                  `اتصال محدود (${reachableCount.toLocaleString('fa-IR')} از ${totalSources.toLocaleString('fa-IR')} منبع)`}
                {feedStatus === 'unavailable' && 'عدم دسترسی به منابع زنده'}
              </span>
              {lastUpdated && feedStatus !== 'loading' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>به‌روزرسانی {formatRelativePersianTime(lastUpdated)}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-[#0D152B] dark:hover:bg-blue-950/70 dark:text-slate-200 border border-slate-200 dark:border-blue-500/20 transition-colors whitespace-nowrap shrink-0"
                aria-label="به‌روزرسانی خودکار خبرها"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-blue-600 dark:text-sky-400 ${
                    isRefreshing ? 'animate-spin' : ''
                  }`}
                  aria-hidden="true"
                />
                <span>به‌روزرسانی</span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-[#0D152B] dark:hover:bg-blue-950/70 dark:text-slate-200 border border-slate-200 dark:border-blue-500/20 transition-colors whitespace-nowrap shrink-0"
                aria-label={theme === 'dark' ? 'تغییر به تم روشن' : 'تغییر به تم تاریک'}
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    <span>تم روشن</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                    <span>تم تاریک</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="دسته‌بندی‌های تخصصی فناوری"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category.id;
            return (
              <button
                key={category.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectCategory(category.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100/80 hover:bg-slate-200/80 text-slate-700 dark:bg-[#0D152B] dark:hover:bg-blue-950/60 dark:text-slate-300 border border-transparent dark:border-blue-500/15'
                }`}
              >
                {category.labelFa}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
