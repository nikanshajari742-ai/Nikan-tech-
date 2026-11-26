import type { User } from 'firebase/auth';
import { LogIn, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { BrandMark } from './BrandMark';

export type ActivePage = 'feed' | 'breaking' | 'bookmarks' | 'sources';

interface HeaderProps {
  activePage: ActivePage;
  bookmarkCount: number;
  user: User | null;
  authLoading: boolean;
  onNavigate: (page: ActivePage) => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Header({
  activePage,
  bookmarkCount,
  user,
  authLoading,
  onNavigate,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: ActivePage; label: string }> = [
    { id: 'feed', label: 'صفحه نخست' },
    { id: 'breaking', label: 'خبرهای فوری' },
    {
      id: 'bookmarks',
      label: bookmarkCount > 0 ? `نشانک‌ها (${bookmarkCount.toLocaleString('fa-IR')})` : 'نشانک‌ها',
    },
    { id: 'sources', label: 'وضعیت منابع' },
  ];

  const handleSelectNav = (page: ActivePage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-surface border-b border-slate-200/80 dark:border-blue-500/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelectNav('feed')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg py-1"
          aria-label="صفحه اصلی نیکان تک"
        >
          <BrandMark className="w-8 h-8 shrink-0" />
          <span
            dir="ltr"
            className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            NIKAN <span className="text-blue-600 dark:text-sky-400">TECH</span>
          </span>
        </button>

        {/* Zone 2: Concise Single-Line Navigation */}
        <nav aria-label="منوی اصلی" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded ${
                  isActive
                    ? 'text-blue-600 dark:text-sky-400'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-blue-600 dark:bg-sky-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action + Mobile Drawer Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              disabled={authLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-900 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 dark:text-slate-100 border border-slate-200 dark:border-blue-500/25 transition-colors whitespace-nowrap shrink-0"
              aria-label={`خروج از حساب ${user.displayName || ''}`}
            >
              <LogOut className="w-4 h-4 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              <span className="max-w-[110px] truncate">{user.displayName || 'خروج'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>ورود با گوگل</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
            aria-label={mobileMenuOpen ? 'بستن منو' : 'باز کردن منو'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="منوی موبایل"
          className="md:hidden border-t border-slate-200/80 dark:border-blue-500/15 bg-white/95 dark:bg-[#070C1C]/95 px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full text-right px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600/10 text-blue-600 dark:text-sky-400'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
