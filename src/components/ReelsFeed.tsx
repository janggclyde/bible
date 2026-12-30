'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Palette } from 'lucide-react';
import type {
  CuratedReel,
  MoodId,
  ThemeId,
  TranslationId,
} from '@/types/verbum';
import { MOOD_OPTIONS } from '@/lib/reels';
import { ReelCard } from './ReelCard';

interface ReelsFeedProps {
  reels: CuratedReel[];
  activeMood?: MoodId;
  onSelectMood?: (mood: MoodId) => void;
  showMoodBar?: boolean;
  headerBadge?: string;
  dailyFeaturedId?: string;
  theme: ThemeId;
  translation: TranslationId;
  likedSet: Set<string>;
  savedSet: Set<string>;
  motionPaused: boolean;
  cleanView: boolean;
  onCleanViewChange: (clean: boolean) => void;
  onActiveReelChange?: (reel: CuratedReel, index: number) => void;
  onToggleLike: (reel: CuratedReel) => void;
  onOpenSave: (reel: CuratedReel) => void;
  onOpenContext: (reel: CuratedReel, initialTab: 'wisdom' | 'chapter') => void;
  onOpenShare: (reel: CuratedReel) => void;
  onCycleTranslation: () => void;
  onCycleTheme: () => void;
  onToggleMotionPaused: () => void;
}

const THEME_SHORT: Record<ThemeId, string> = {
  classical: 'Classical Art',
  dark: 'Contemplative',
  parchment: 'Parchment',
};

export function ReelsFeed({
  reels,
  activeMood = 'all',
  onSelectMood,
  showMoodBar = true,
  headerBadge,
  dailyFeaturedId,
  theme,
  translation,
  likedSet,
  savedSet,
  motionPaused,
  cleanView,
  onCleanViewChange,
  onActiveReelChange,
  onToggleLike,
  onOpenSave,
  onOpenContext,
  onOpenShare,
  onCycleTranslation,
  onCycleTheme,
  onToggleMotionPaused,
}: ReelsFeedProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [liveStatus, setLiveStatus] = useState('');
  const hasInteractedRef = useRef(false);

  const safeIndex = Math.min(activeIndex, Math.max(0, reels.length - 1));
  const currentReel = reels[safeIndex];

  // Reset scroll position smoothly when the feed mood/list changes
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setActiveIndex(0);
  }, [activeMood, reels.length > 0 ? reels[0]?.id : 'empty']);

  // Notify parent when active reel settles
  useEffect(() => {
    if (currentReel) {
      onActiveReelChange?.(currentReel, safeIndex);
    }
  }, [currentReel, safeIndex, onActiveReelChange]);

  // Modern Web Guidance: use scrollsnapchange where supported, fallback to IntersectionObserver
  useEffect(() => {
    const track = trackRef.current;
    if (!track || reels.length === 0) return;

    const handleSnapIndex = (nextIdx: number) => {
      if (Number.isNaN(nextIdx) || nextIdx < 0 || nextIdx >= reels.length) return;
      setActiveIndex((prev) => {
        if (prev !== nextIdx && hasInteractedRef.current) {
          const r = reels[nextIdx];
          if (r) {
            setLiveStatus(
              `Verse ${nextIdx + 1} of ${reels.length}: ${r.citation[translation]}`,
            );
          }
        }
        return nextIdx;
      });
    };

    const markInteracted = () => {
      hasInteractedRef.current = true;
    };
    track.addEventListener('pointerdown', markInteracted, { passive: true });
    track.addEventListener('wheel', markInteracted, { passive: true });

    if ('onscrollsnapchange' in HTMLElement.prototype) {
      const onSnapChange = (ev: Event) => {
        const snapTarget = (ev as Event & { snapTargetBlock?: HTMLElement | null })
          .snapTargetBlock;
        if (!snapTarget) return;
        const idx = Number(snapTarget.dataset.reelIndex);
        handleSnapIndex(idx);
      };
      track.addEventListener('scrollsnapchange', onSnapChange);
      return () => {
        track.removeEventListener('scrollsnapchange', onSnapChange);
        track.removeEventListener('pointerdown', markInteracted);
        track.removeEventListener('wheel', markInteracted);
      };
    }

    const slides = track.querySelectorAll<HTMLElement>('[data-reel-index]');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.reelIndex);
            handleSnapIndex(idx);
          }
        }
      },
      { root: track, threshold: [0.6, 0.85] },
    );

    slides.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      track.removeEventListener('pointerdown', markInteracted);
      track.removeEventListener('wheel', markInteracted);
    };
  }, [reels, translation]);

  const scrollToSlide = useCallback(
    (targetIdx: number) => {
      const track = trackRef.current;
      if (!track || reels.length === 0) return;
      const clamped = Math.max(0, Math.min(reels.length - 1, targetIdx));
      hasInteractedRef.current = true;
      const slide = track.querySelector<HTMLElement>(
        `[data-reel-index="${clamped}"]`,
      );
      if (!slide) return;
      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;
      track.scrollTo({
        top: slide.offsetTop,
        behavior: prefersReduced ? 'auto' : 'smooth',
      });
    },
    [reels.length],
  );

  // Desktop keyboard navigation (ArrowUp/Down, J/K, Space for Clean View)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        (e.target as HTMLElement | null)?.closest('dialog[open]')
      ) {
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        scrollToSlide(safeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        scrollToSlide(safeIndex - 1);
      } else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        onCleanViewChange(!cleanView);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, scrollToSlide, cleanView, onCleanViewChange]);

  const isParchment = theme === 'parchment';

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Roman Catholic Scripture Reels"
      className="relative flex h-full w-full items-center justify-center"
    >
      {/* Main 9:16 Centered Stage on Desktop / Full-Bleed on Mobile */}
      <div className="relative h-full w-full overflow-hidden md:h-[min(calc(100dvh-2.25rem),860px)] md:w-[min(calc((100dvh-2.25rem)*0.5625),456px)] md:rounded-[28px] md:border md:border-[#DFBE78]/20 md:shadow-[0_28px_80px_rgba(0,0,0,0.72)]">
        {/* Top Floating Verbum Header & Uplifting Mood Filter Pills */}
        <header
          className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2.5 px-4 pt-3.5 pb-2 transition-opacity duration-200 sm:px-5 ${
            cleanView ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="pointer-events-auto flex items-center gap-2">
              <h1
                className="font-serif text-[1.35rem] font-semibold tracking-[0.06em]"
                style={{
                  color: isParchment ? '#241B13' : '#FAF5EA',
                  textShadow: isParchment
                    ? 'none'
                    : '0 2px 12px rgba(0, 0, 0, 0.55)',
                }}
              >
                Verbum
              </h1>
              {headerBadge && (
                <span
                  className="rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase backdrop-blur-md"
                  style={{
                    backgroundColor: isParchment
                      ? 'rgba(255,250,240,0.82)'
                      : 'rgba(16,13,10,0.52)',
                    borderColor: isParchment
                      ? 'rgba(139,46,46,0.28)'
                      : 'rgba(235,208,147,0.34)',
                    color: isParchment ? '#8B2E2E' : '#EBD093',
                  }}
                >
                  {headerBadge}
                </span>
              )}
            </div>

            <button
              type="button"
              id="theme-quick-switch"
              onClick={onCycleTheme}
              aria-label={`Switch visual theme (currently ${THEME_SHORT[theme]})`}
              className="pointer-events-auto inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur-md transition hover:scale-[1.02] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78]"
              style={{
                backgroundColor: isParchment
                  ? 'rgba(255,250,240,0.82)'
                  : 'rgba(16,13,10,0.52)',
                borderColor: isParchment
                  ? 'rgba(36,27,19,0.2)'
                  : 'rgba(235,208,147,0.28)',
                color: isParchment ? '#241B13' : '#F4ECE0',
              }}
            >
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{THEME_SHORT[theme]}</span>
            </button>
          </div>

          {showMoodBar && onSelectMood && (
            <nav
              aria-label="Uplifting Scripture moods"
              className="pointer-events-auto no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:-mx-5 sm:px-5"
            >
              {MOOD_OPTIONS.map((m) => {
                const selected = activeMood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    id={`mood-${m.id}`}
                    onClick={() => onSelectMood(m.id)}
                    aria-pressed={selected}
                    className={`min-h-[30px] shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78] ${
                      selected
                        ? isParchment
                          ? 'border-[#8B2E2E] bg-[#8B2E2E] text-[#FAF5EA]'
                          : 'border-[#EBD093] bg-[#EBD093] text-[#17120B]'
                        : isParchment
                          ? 'border-[#241B13]/15 bg-[#FFFBF2]/72 text-[#3A2D21] hover:bg-[#FFFBF2]'
                          : 'border-white/15 bg-black/38 text-[#F4ECE0]/90 backdrop-blur-md hover:bg-black/55'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </nav>
          )}
        </header>

        {/* Scroll-Snap Vertical Feed */}
        <div
          ref={trackRef}
          tabIndex={0}
          role="region"
          aria-label="Swipeable Bible verses"
          className="reels-track h-full w-full focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#DFBE78]"
        >
          {reels.map((reel, idx) => (
            <ReelCard
              key={reel.id}
              reel={reel}
              index={idx}
              total={reels.length}
              active={idx === safeIndex}
              theme={theme}
              translation={translation}
              isLiked={likedSet.has(reel.id)}
              isSaved={savedSet.has(reel.id)}
              isDailyFeatured={
                activeMood === 'all' && dailyFeaturedId === reel.id && idx === 0
              }
              motionPaused={motionPaused}
              cleanView={cleanView}
              onCleanViewChange={onCleanViewChange}
              onToggleLike={onToggleLike}
              onOpenSave={onOpenSave}
              onOpenContext={onOpenContext}
              onOpenShare={onOpenShare}
              onCycleTranslation={onCycleTranslation}
              onToggleMotionPaused={onToggleMotionPaused}
            />
          ))}
        </div>

        {/* Clean View restore banner */}
        {cleanView && (
          <div className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex justify-center">
            <button
              type="button"
              onClick={() => onCleanViewChange(false)}
              className="pointer-events-auto rounded-full border border-white/20 bg-black/45 px-3.5 py-1 text-[11px] font-medium tracking-wider text-white/90 uppercase backdrop-blur-md"
            >
              Clean View · Release or Tap to Show Controls
            </button>
          </div>
        )}
      </div>

      {/* Desktop Prev/Next Navigation Controls Beside the 9:16 Stage */}
      <div
        className={`hidden flex-col items-center gap-3 pl-5 transition-opacity duration-200 md:flex ${
          cleanView ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <button
          type="button"
          id="reel-prev-btn"
          onClick={() => scrollToSlide(safeIndex - 1)}
          disabled={safeIndex <= 0}
          aria-label="Previous Bible verse"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DFBE78]/25 bg-[#191511]/80 text-[#F4E6C8] backdrop-blur-md transition hover:border-[#DFBE78]/55 hover:bg-[#241E17] disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78]"
        >
          <ChevronUp className="h-5 w-5" />
        </button>

        <span className="text-[11px] font-medium tabular-nums text-[#C2B7A5]">
          {safeIndex + 1}/{reels.length}
        </span>

        <button
          type="button"
          id="reel-next-btn"
          onClick={() => scrollToSlide(safeIndex + 1)}
          disabled={safeIndex >= reels.length - 1}
          aria-label="Next Bible verse"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[#DFBE78]/25 bg-[#191511]/80 text-[#F4E6C8] backdrop-blur-md transition hover:border-[#DFBE78]/55 hover:bg-[#241E17] disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78]"
        >
          <ChevronDown className="h-5 w-5" />
        </button>

        <div className="mt-3 flex flex-col items-center gap-1 text-center text-[10px] tracking-wider text-[#9A8E7D] uppercase">
          <span>↑ ↓ / J K</span>
          <span>Space · Clean</span>
        </div>
      </div>

      {/* Screen-reader polite announcement when active slide settles */}
      <p className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </p>
    </section>
  );
}
