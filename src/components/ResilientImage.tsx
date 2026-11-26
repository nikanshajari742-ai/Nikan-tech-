import { useEffect, useState } from 'react';
import type { NewsCategory } from '../types/news';
import { FALLBACK_CATEGORY_IMAGES } from '../utils/newsLogic';

interface ResilientImageProps {
  src: string;
  alt: string;
  category: NewsCategory;
  className?: string;
}

export function ResilientImage({ src, alt, category, className = '' }: ResilientImageProps) {
  const fallbackSrc = FALLBACK_CATEGORY_IMAGES[category];
  const [currentSrc, setCurrentSrc] = useState(src || fallbackSrc);
  const [exhausted, setExhausted] = useState(false);

  useEffect(() => {
    setCurrentSrc(src || fallbackSrc);
    setExhausted(false);
  }, [src, fallbackSrc]);

  if (exhausted) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full bg-gradient-to-br from-slate-900 via-[#0B1736] to-blue-950 flex items-center justify-center p-4 ${className}`}
      >
        <span className="text-xs font-mono text-blue-300/70 tracking-wider">NIKAN TECH</span>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        } else {
          setExhausted(true);
        }
      }}
      className={className}
    />
  );
}
