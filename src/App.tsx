import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArticleDetailView } from './components/ArticleDetailView';
import { BookmarksView } from './components/BookmarksView';
import { BreakingTicker } from './components/BreakingTicker';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type ActivePage } from './components/Header';
import { NewsFeedView } from './components/NewsFeedView';
import { SourcesStatusView } from './components/SourcesStatusView';
import { WorkspaceBar } from './components/WorkspaceBar';
import {
  auth,
  removeBookmarkFromFirestore,
  saveBookmarkToFirestore,
  signInWithGoogle,
  signOutUser,
  subscribeUserBookmarks,
  syncUserProfile,
  testFirestoreConnection,
} from './firebase';
import type {
  BookmarkItem,
  CategoryFilter,
  NewsArticle,
  NewsFeedResponse,
} from './types/news';
import { filterArticles } from './utils/newsLogic';

const LOCAL_BOOKMARKS_KEY = 'nikan_tech_bookmarks';
const LOCAL_THEME_KEY = 'nikan_tech_theme';

function loadLocalBookmarks(): BookmarkItem[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOOKMARKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalBookmarks(items: BookmarkItem[]): void {
  try {
    localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota failures
  }
}

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(LOCAL_THEME_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'dark';
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [activePage, setActivePage] = useState<ActivePage>('feed');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);

  const [feedData, setFeedData] = useState<NewsFeedResponse | null>(null);
  const [feedLoading, setFeedLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [localBookmarks, setLocalBookmarks] = useState<BookmarkItem[]>(loadLocalBookmarks);
  const [cloudBookmarks, setCloudBookmarks] = useState<BookmarkItem[]>([]);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(LOCAL_THEME_KEY, theme);
    } catch {
      // ignore
    }
    if (user) {
      void syncUserProfile(user, theme).catch(() => {});
    }
  }, [theme, user]);

  // Verify Firestore connection and listen to auth
  useEffect(() => {
    void testFirestoreConnection();
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setCloudBookmarks([]);
      }
    });
    return () => unsubAuth();
  }, []);

  // Subscribe to Firestore bookmarks when signed in
  useEffect(() => {
    if (!user) return;
    const unsub = subscribeUserBookmarks(
      user.uid,
      (items) => setCloudBookmarks(items),
      () => setBannerNotice('همگام‌سازی ابری نشانک‌ها با خطای دسترسی مواجه شد.'),
    );
    return () => unsub();
  }, [user]);

  const fetchNews = useCallback(async (forceRefresh: boolean = false) => {
    if (forceRefresh) {
      setIsRefreshing(true);
    } else {
      setFeedLoading(true);
    }
    try {
      const res = await fetch(forceRefresh ? '/api/news?refresh=1' : '/api/news');
      const data = (await res.json()) as NewsFeedResponse;
      setFeedData(data);
    } catch {
      setFeedData({
        status: 'unavailable',
        lastUpdated: new Date().toISOString(),
        nextRefreshSeconds: 60,
        translationActive: false,
        reachableCount: 0,
        totalSources: 0,
        articles: [],
        sources: [],
        message: 'اتصال به سرور خبری نیکان تک برقرار نشد.',
      });
    } finally {
      setFeedLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load + automatic periodic refresh every 3 minutes
  useEffect(() => {
    void fetchNews(false);
    const interval = setInterval(() => {
      void fetchNews(false);
    }, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchNews]);

  const activeBookmarks = user ? cloudBookmarks : localBookmarks;

  const bookmarkedIds = useMemo(
    () => new Set(activeBookmarks.map((b) => b.id)),
    [activeBookmarks],
  );

  const handleToggleBookmark = async (article: NewsArticle) => {
    const exists = bookmarkedIds.has(article.id);
    if (user) {
      try {
        if (exists) {
          await removeBookmarkFromFirestore(user.uid, article.id);
        } else {
          await saveBookmarkToFirestore(user.uid, article);
        }
      } catch {
        setBannerNotice('خطا در ذخیره نشانک در حساب ابری.');
      }
      return;
    }

    setLocalBookmarks((prev) => {
      const next = exists
        ? prev.filter((item) => item.id !== article.id)
        : [
            {
              id: article.id,
              title: article.title,
              originalTitle: article.originalTitle,
              summary: article.summary,
              source: article.source,
              category: article.category,
              url: article.url,
              imageUrl: article.imageUrl,
              publishedAt: article.publishedAt,
              savedAt: new Date().toISOString(),
            },
            ...prev,
          ];
      saveLocalBookmarks(next);
      return next;
    });
  };

  const handleRemoveBookmark = async (bookmarkId: string) => {
    if (user) {
      try {
        await removeBookmarkFromFirestore(user.uid, bookmarkId);
      } catch {
        setBannerNotice('خطا در حذف نشانک از حساب ابری.');
      }
      return;
    }
    setLocalBookmarks((prev) => {
      const next = prev.filter((b) => b.id !== bookmarkId);
      saveLocalBookmarks(next);
      return next;
    });
  };

  const handleSignIn = async () => {
    setAuthLoading(true);
    setBannerNotice(null);
    try {
      const signedInUser = await signInWithGoogle();
      // Migrate local bookmarks cleanly on login
      for (const localItem of localBookmarks) {
        await saveBookmarkToFirestore(signedInUser.uid, {
          ...localItem,
          originalSummary: localItem.summary,
          contentSnippet: localItem.summary,
          sourceDomain: '',
          isTranslated: true,
          isBreaking: false,
          readTimeMinutes: 3,
          language: 'fa',
        }).catch(() => {});
      }
    } catch {
      setBannerNotice('ورود با حساب گوگل لغو شد یا در محیط فعلی مسدود است.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    try {
      await signOutUser();
    } finally {
      setAuthLoading(false);
    }
  };

  const allArticles = feedData?.articles ?? [];

  const filteredArticles = useMemo(() => {
    const base =
      activePage === 'breaking' ? allArticles.filter((a) => a.isBreaking) : allArticles;
    return filterArticles(base.length > 0 || activePage !== 'breaking' ? base : allArticles.slice(0, 12), {
      category: selectedCategory,
      query: searchQuery,
    });
  }, [allArticles, activePage, selectedCategory, searchQuery]);

  const breakingTickerArticles = useMemo(
    () => allArticles.filter((a) => a.isBreaking).slice(0, 8),
    [allArticles],
  );

  const relatedArticles = useMemo(() => {
    if (!selectedArticle) return [];
    return allArticles
      .filter((a) => a.id !== selectedArticle.id && a.category === selectedArticle.category)
      .slice(0, 3);
  }, [allArticles, selectedArticle]);

  const handleOpenArticle = (article: NewsArticle) => {
    setSelectedArticle(article);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBookmark = (bookmark: BookmarkItem) => {
    const liveMatch = allArticles.find((a) => a.id === bookmark.id);
    if (liveMatch) {
      handleOpenArticle(liveMatch);
      return;
    }
    handleOpenArticle({
      ...bookmark,
      originalSummary: bookmark.summary,
      contentSnippet: bookmark.summary,
      sourceDomain: bookmark.source,
      isTranslated: true,
      isBreaking: false,
      readTimeMinutes: 3,
      language: 'fa',
    });
  };

  const feedStatus = feedLoading && !feedData ? 'loading' : feedData?.status ?? 'unavailable';

  return (
    <ErrorBoundary>
      <div className="min-h-screen w-full overflow-x-hidden flex flex-col bg-slate-50 text-slate-900 dark:bg-[#050811] dark:text-slate-100 transition-colors duration-200">
        <Header
          activePage={activePage}
          bookmarkCount={activeBookmarks.length}
          user={user}
          authLoading={authLoading}
          onNavigate={(page) => {
            setSelectedArticle(null);
            setActivePage(page);
          }}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        {!selectedArticle && activePage !== 'sources' && (
          <WorkspaceBar
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            theme={theme}
            feedStatus={feedStatus}
            reachableCount={feedData?.reachableCount ?? 0}
            totalSources={feedData?.totalSources ?? 0}
            lastUpdated={feedData?.lastUpdated ?? ''}
            isRefreshing={isRefreshing}
            onSelectCategory={(cat) => {
              setSelectedCategory(cat);
              if (activePage === 'bookmarks') {
                setActivePage('feed');
              }
            }}
            onSearchChange={(q) => {
              setSearchQuery(q);
              if (activePage === 'bookmarks') {
                setActivePage('feed');
              }
            }}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            onRefresh={() => void fetchNews(true)}
          />
        )}

        {!selectedArticle && activePage === 'feed' && (
          <BreakingTicker
            articles={breakingTickerArticles.length > 0 ? breakingTickerArticles : allArticles.slice(0, 6)}
            onSelectArticle={handleOpenArticle}
          />
        )}

        {bannerNotice && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
            <div
              role="status"
              className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-700 dark:text-amber-300 flex items-center justify-between gap-4"
            >
              <span>{bannerNotice}</span>
              <button
                type="button"
                onClick={() => setBannerNotice(null)}
                className="text-xs font-semibold underline shrink-0"
              >
                بستن
              </button>
            </div>
          </div>
        )}

        <main className="flex-1">
          {selectedArticle ? (
            <ArticleDetailView
              article={selectedArticle}
              relatedArticles={relatedArticles}
              isBookmarked={bookmarkedIds.has(selectedArticle.id)}
              onBack={() => setSelectedArticle(null)}
              onSelectArticle={handleOpenArticle}
              onToggleBookmark={handleToggleBookmark}
            />
          ) : activePage === 'bookmarks' ? (
            <BookmarksView
              bookmarks={activeBookmarks}
              user={user}
              onOpenBookmark={handleOpenBookmark}
              onRemoveBookmark={handleRemoveBookmark}
              onSignIn={handleSignIn}
              onGoToFeed={() => setActivePage('feed')}
            />
          ) : activePage === 'sources' ? (
            <SourcesStatusView
              sources={feedData?.sources ?? []}
              feedStatus={feedStatus}
              lastUpdated={feedData?.lastUpdated ?? ''}
              translationActive={feedData?.translationActive ?? false}
              isRefreshing={isRefreshing}
              onRefresh={() => void fetchNews(true)}
            />
          ) : (
            <NewsFeedView
              articles={filteredArticles}
              bookmarkedIds={bookmarkedIds}
              feedStatus={feedStatus}
              statusMessage={feedData?.message}
              selectedCategory={selectedCategory}
              searchQuery={searchQuery}
              onlyBreaking={activePage === 'breaking'}
              onSelectArticle={handleOpenArticle}
              onToggleBookmark={handleToggleBookmark}
              onResetFilters={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              onRetryFeed={() => void fetchNews(true)}
              onOpenSources={() => setActivePage('sources')}
            />
          )}
        </main>

        <footer className="border-t border-slate-200/80 dark:border-blue-500/15 bg-white/60 dark:bg-[#070B18]/80 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span dir="ltr" className="font-bold text-slate-800 dark:text-slate-200">
                NIKAN TECH
              </span>
              <span aria-hidden="true">·</span>
              <span>پایگاه خبری و تحلیلی فناوری — انتشار لحظه‌ای از منابع معتبر</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedArticle(null);
                  setActivePage('sources');
                }}
                className="hover:text-blue-600 dark:hover:text-sky-400 transition-colors"
              >
                شفافیت منابع خبری
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedArticle(null);
                  setActivePage('bookmarks');
                }}
                className="hover:text-blue-600 dark:hover:text-sky-400 transition-colors"
              >
                مقالات ذخیره‌شده
              </button>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
