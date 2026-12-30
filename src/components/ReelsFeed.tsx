'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ChevronDown,
  ChevronUp,
  Hash,
  Palette,
  Shuffle,
  X,
} from 'lucide-react';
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
  shuffleNonce?: number;
  onShuffle?: () => void;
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

/** Render at most 2 * OVERSCAN + 1 = 7 ReelCard DOM nodes even across 10,000+ verses. */
const VIRTUAL_OVERSCAN = 3;

export function ReelsFeed({
  reels,
  activeMood = 'all',
  onSelectMood,
  showMoodBar = true,
  headerBadge,
  dailyFeaturedId,
  shuffleNonce = 0,
  onShuffle,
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
  const [slideHeight, setSlideHeight] = useState(0);
  const [liveStatus, setLiveStatus] = useState('');
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpInput, setJumpInput] = useState('');
  const [jumpTick, setJumpTick] = useState(0);
  const hasInteractedRef = useRef(false);
  const activeIndexRef = useRef(0);
  const pendingJumpRef = useRef<number | null>(null);
  const suppressScrollUntilRef = useRef(0);

  const safeIndex = Math.min(activeIndex, Math.max(0, reels.length - 1));
  activeIndexRef.current = safeIndex;
  const currentReel = reels[safeIndex];

  const performInstantJump = useCallback((clampedIdx: number) => {
    pendingJumpRef.current = clampedIdx;
    suppressScrollUntilRef.current =
      typeof performance !== 'undefined' ? performance.now() + 200 : 0;
    setActiveIndex(clampedIdx);
    setJumpTick((t) => t + 1);
  }, []);

  // Measure exact vertical stage height for O(1) virtualized scroll-snap positioning
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const updateHeight = () => {
      const nextH = track.clientHeight;
      if (nextH > 0) {
        setSlideHeight((prev) => {
          if (prev > 0 && prev !== nextH) {
            const prevBehavior = track.style.scrollBehavior;
            const prevSnap = track.style.scrollSnapType;
            track.style.scrollBehavior = 'auto';
            track.style.scrollSnapType = 'none';
            track.scrollTop = activeIndexRef.current * nextH;
            void track.offsetTop;
            track.style.scrollSnapType = prevSnap;
            track.style.scrollBehavior = prevBehavior;
          }
          return nextH;
        });
      }
    };

    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(track);
    return () => ro.disconnect();
  }, []);

  // Apply instant long-range jumps AFTER React has mounted the target slide window
  useLayoutEffect(() => {
    const targetIdx = pendingJumpRef.current;
    if (targetIdx === null) return;
    const track = trackRef.current;
    if (!track) return;
    const h = slideHeight > 0 ? slideHeight : track.clientHeight;
    if (h <= 0) return;

    pendingJumpRef.current = null;
    const prevBehavior = track.style.scrollBehavior;
    const prevSnap = track.style.scrollSnapType;
    track.style.scrollBehavior = 'auto';
    track.style.scrollSnapType = 'none';
    track.scrollTop = targetIdx * h;
    void track.offsetTop;
    track.style.scrollSnapType = prevSnap;
    track.style.scrollBehavior = prevBehavior;
  }, [jumpTick, slideHeight]);

  // Reset scroll to slide 0 ONLY when mood, shuffle, or opening verse genuinely changes
  // (hydrating the full 10,000 one-liners keeps slide 0 unchanged so scroll never jumps)
  const firstReelId = reels.length > 0 ? reels[0].id : 'empty';
  useEffect(() => {
    performInstantJump(0);
    setJumpOpen(false);
  }, [activeMood, shuffleNonce, firstReelId, performInstantJump]);

  // Notify parent when active reel settles
  useEffect(() => {
    if (currentReel) {
      onActiveReelChange?.(currentReel, safeIndex);
    }
  }, [currentReel, safeIndex, onActiveReelChange]);

  // Combine Modern Web Guidance scrollsnapchange with rAF-throttled scroll tracking
  // so fast flicks and long scrollbar drags across 10,000 slides stay 60fps smooth
  useEffect(() => {
    const track = trackRef.current;
    if (!track || reels.length === 0) return;

    const commitIndex = (nextIdx: number, announce = false) => {
      if (Number.isNaN(nextIdx)) return;
      const clamped = Math.max(0, Math.min(reels.length - 1, nextIdx));
      setActiveIndex((prev) => {
        if (prev !== clamped && announce && hasInteractedRef.current) {
          const r = reels[clamped];
          if (r) {
            setLiveStatus(
              `Verse ${clamped + 1} of ${reels.length}: ${r.citation[translation]}`,
            );
          }
        }
        return clamped;
      });
    };

    const markInteracted = () => {
      hasInteractedRef.current = true;
    };
    track.addEventListener('pointerdown', markInteracted, { passive: true });
    track.addEventListener('wheel', markInteracted, { passive: true });

    let rafId = 0;
    const onScroll = () => {
      if (
        pendingJumpRef.current !== null ||
        performance.now() < suppressScrollUntilRef.current
      ) {
        return;
      }
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (
          pendingJumpRef.current !== null ||
          performance.now() < suppressScrollUntilRef.current
        ) {
          return;
        }
        const h = track.clientHeight;
        if (h <= 0) return;
        const approxIdx = Math.round(track.scrollTop / h);
        commitIndex(approxIdx, false);
      });
    };
    track.addEventListener('scroll', onScroll, { passive: true });

    let onSnapChange: ((ev: Event) => void) | null = null;
    if ('onscrollsnapchange' in HTMLElement.prototype) {
      onSnapChange = (ev: Event) => {
        if (
          pendingJumpRef.current !== null ||
          performance.now() < suppressScrollUntilRef.current
        ) {
          return;
        }
        const snapTarget = (ev as Event & { snapTargetBlock?: HTMLElement | null })
          .snapTargetBlock;
        if (!snapTarget) return;
        const idx = Number(snapTarget.dataset.reelIndex);
        commitIndex(idx, true);
      };
      track.addEventListener('scrollsnapchange', onSnapChange);
    }

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      track.removeEventListener('scroll', onScroll);
      if (onSnapChange) {
        track.removeEventListener('scrollsnapchange', onSnapChange);
      }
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

      const h = slideHeight > 0 ? slideHeight : track.clientHeight;
      if (h <= 0) return;

      const distance = Math.abs(clamped - activeIndexRef.current);
      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches;

      if (distance > 2 || prefersReduced) {
        // Instant jump across hundreds/thousands of verses: mount target window first, then jump in useLayoutEffect
        performInstantJump(clamped);
        const r = reels[clamped];
        if (r) {
          setLiveStatus(
            `Verse ${clamped + 1} of ${reels.length}: ${r.citation[translation]}`,
          );
        }
      } else {
        track.scrollTo({
          top: clamped * h,
          behavior: 'smooth',
        });
      }
    },
    [reels, slideHeight, translation, performInstantJump],
  );

  // Desktop keyboard navigation (ArrowUp/Down, J/K, G for Jump, Space for Clean View)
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
      } else if (e.key === 'g' || e.key === 'G') {
        e.preventDefault();
        setJumpInput(String(safeIndex + 1));
        setJumpOpen((open) => !open);
      } else if (e.key === ' ' && tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        onCleanViewChange(!cleanView);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, scrollToSlide, cleanView, onCleanViewChange]);

  // Compute the O(1) visible slice of slides to mount in the DOM
  const visibleIndices = useMemo(() => {
    if (reels.length === 0) return [];
    if (slideHeight <= 0) {
      // Pre-measurement SSR / initial frame: mount just top 3 slides
      const initialCount = Math.min(3, reels.length);
      return Array.from({ length: initialCount }, (_, i) => i);
    }
    const start = Math.max(0, safeIndex - VIRTUAL_OVERSCAN);
    const end = Math.min(reels.length - 1, safeIndex + VIRTUAL_OVERSCAN);
    const out: number[] = [];
    for (let i = start; i <= end; i++) out.push(i);
    return out;
  }, [reels.length, safeIndex, slideHeight]);

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(jumpInput.replace(/[^\d]/g, ''), 10);
    if (Number.isNaN(parsed)) return;
    const clampedIdx = Math.max(0, Math.min(reels.length - 1, parsed - 1));
    scrollToSlide(clampedIdx);
    setJumpOpen(false);
  };

  const isParchment = theme === 'parchment';
  const formattedIndex = (safeIndex + 1).toLocaleString();
  const formattedTotal = reels.length.toLocaleString();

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
              {!headerBadge && reels.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setJumpInput(String(safeIndex + 1));
                    setJumpOpen((v) => !v);
                  }}
                  aria-label={`Verse ${formattedIndex} of ${formattedTotal}. Click to jump to any verse`}
                  className="inline-flex min-h-[26px] items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums tracking-wider backdrop-blur-md transition hover:scale-[1.02] md:hidden"
                  style={{
                    backgroundColor: isParchment
                      ? 'rgba(255,250,240,0.82)'
                      : 'rgba(16,13,10,0.52)',
                    borderColor: isParchment
                      ? 'rgba(139,46,46,0.24)'
                      : 'rgba(235,208,147,0.28)',
                    color: isParchment ? '#8B2E2E' : '#EBD093',
                  }}
                >
                  <span>
                    {formattedIndex}/{formattedTotal}
                  </span>
                </button>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {onShuffle && (
                <button
                  type="button"
                  id="mobile-shuffle-btn"
                  onClick={onShuffle}
                  aria-label="Shuffle Bible one-liners"
                  title="Shuffle verses"
                  className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full border backdrop-blur-md transition hover:scale-[1.02] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78] md:hidden"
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
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                id="theme-quick-switch"
                onClick={onCycleTheme}
                aria-label={`Switch visual theme (currently ${THEME_SHORT[theme]})`}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur-md transition hover:scale-[1.02] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78]"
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

          {/* Compact Jump-to-Verse Overlay (for effortlessly jumping across 10,000 one-liners) */}
          {jumpOpen && (
            <form
              onSubmit={handleJumpSubmit}
              className="pointer-events-auto mt-1 flex items-center gap-2 self-start rounded-2xl border border-[#DFBE78]/35 bg-[#15120E]/92 px-3 py-2 text-[#FAF5EA] shadow-2xl backdrop-blur-xl"
            >
              <Hash className="h-3.5 w-3.5 text-[#DFBE78]" aria-hidden="true" />
              <label htmlFor="reel-jump-input" className="sr-only">
                Jump to verse number (1 to {reels.length})
              </label>
              <input
                id="reel-jump-input"
                type="number"
                min={1}
                max={reels.length}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder={`1–${reels.length}`}
                autoFocus
                className="w-24 rounded-lg border border-white/15 bg-black/45 px-2 py-1 text-xs font-semibold tabular-nums text-[#FAF5EA] focus:border-[#DFBE78] focus:outline-none"
              />
              <button
                type="submit"
                id="reel-jump-submit"
                className="rounded-lg bg-[#DFBE78] px-2.5 py-1 text-[11px] font-semibold text-[#17120B] transition hover:bg-[#EBD093]"
              >
                Go
              </button>
              <button
                type="button"
                onClick={() => setJumpOpen(false)}
                aria-label="Close jump input"
                className="rounded-lg p-1 text-[#C2B7A5] hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
        </header>

        {/* Virtualized Scroll-Snap Vertical Feed (O(1) DOM size for 10,000+ verses) */}
        <div
          ref={trackRef}
          tabIndex={0}
          role="region"
          aria-label="Swipeable Bible verses"
          className="reels-track h-full w-full focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#DFBE78]"
        >
          <div
            style={
              slideHeight > 0
                ? {
                    position: 'relative',
                    width: '100%',
                    height: `${reels.length * slideHeight}px`,
                  }
                : { height: '100%', width: '100%' }
            }
          >
            {visibleIndices.map((idx) => {
              const reel = reels[idx];
              if (!reel) return null;
              const isSlideActive = idx === safeIndex;
              const isSlideNear = Math.abs(idx - safeIndex) === 1;
              return (
                <ReelCard
                  key={reel.id}
                  reel={reel}
                  index={idx}
                  total={reels.length}
                  active={isSlideActive}
                  nearActive={isSlideNear}
                  slideStyle={
                    slideHeight > 0
                      ? {
                          position: 'absolute',
                          top: `${idx * slideHeight}px`,
                          left: 0,
                          right: 0,
                          height: `${slideHeight}px`,
                        }
                      : undefined
                  }
                  theme={theme}
                  translation={translation}
                  isLiked={likedSet.has(reel.id)}
                  isSaved={savedSet.has(reel.id)}
                  isDailyFeatured={
                    activeMood === 'all' &&
                    shuffleNonce === 0 &&
                    dailyFeaturedId === reel.id &&
                    idx === 0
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
              );
            })}
          </div>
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

      {/* Desktop Prev/Next, Jump & Shuffle Controls Beside the 9:16 Stage */}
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

        <button
          type="button"
          id="reel-counter-btn"
          onClick={() => {
            setJumpInput(String(safeIndex + 1));
            setJumpOpen((v) => !v);
          }}
          title="Jump to any verse number (G)"
          aria-label={`Verse ${formattedIndex} of ${formattedTotal}. Click to jump`}
          className="rounded-full border border-[#DFBE78]/20 bg-[#191511]/75 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#E4D5B8] transition hover:border-[#DFBE78]/50 hover:text-[#F8E7BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78]"
        >
          {formattedIndex}/{formattedTotal}
        </button>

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

        {onShuffle && (
          <button
            type="button"
            id="reel-shuffle-btn"
            onClick={onShuffle}
            title="Shuffle all 10,000 one-liners"
            aria-label="Shuffle Bible verses"
            className="mt-1 flex h-10 w-10 items-center justify-center rounded-full border border-[#DFBE78]/22 bg-[#191511]/80 text-[#DFBE78] backdrop-blur-md transition hover:border-[#DFBE78]/55 hover:bg-[#241E17] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78]"
          >
            <Shuffle className="h-4 w-4" />
          </button>
        )}

        <div className="mt-2 flex flex-col items-center gap-1 text-center text-[10px] tracking-wider text-[#9A8E7D] uppercase">
          <span>↑ ↓ / J K</span>
          <span>G · Jump</span>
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
