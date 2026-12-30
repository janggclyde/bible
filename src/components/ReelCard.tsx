'use client';

import { useCallback, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  ChevronRight,
  Heart,
  Pause,
  Play,
  Share2,
  Sparkles,
} from 'lucide-react';
import type { CuratedReel, ThemeId, TranslationId } from '@/types/verbum';
import { getMediaAsset } from '@/lib/media';
import { TRANSLATION_LABELS } from '@/lib/canon';
import { AmbientMotionLayer } from './AmbientMotionLayer';

interface ReelCardProps {
  reel: CuratedReel;
  index: number;
  total: number;
  active: boolean;
  nearActive?: boolean;
  slideStyle?: React.CSSProperties;
  theme: ThemeId;
  translation: TranslationId;
  isLiked: boolean;
  isSaved: boolean;
  isDailyFeatured?: boolean;
  motionPaused: boolean;
  cleanView: boolean;
  onCleanViewChange: (clean: boolean) => void;
  onToggleLike: (reel: CuratedReel) => void;
  onOpenSave: (reel: CuratedReel) => void;
  onOpenContext: (reel: CuratedReel, initialTab: 'wisdom' | 'chapter') => void;
  onOpenShare: (reel: CuratedReel) => void;
  onCycleTranslation: () => void;
  onToggleMotionPaused: () => void;
}

const MOOD_LABEL: Record<CuratedReel['mood'], string> = {
  hope: 'Hope',
  peace: 'Peace',
  kindness: 'Kindness & Mercy',
  courage: 'Courage',
  gratitude: 'Gratitude',
  joy: 'Joy',
  comfort: 'Comfort',
};

export function ReelCard({
  reel,
  index,
  total,
  active,
  nearActive = false,
  slideStyle,
  theme,
  translation,
  isLiked,
  isSaved,
  isDailyFeatured,
  motionPaused,
  cleanView,
  onCleanViewChange,
  onToggleLike,
  onOpenSave,
  onOpenContext,
  onOpenShare,
  onCycleTranslation,
  onToggleMotionPaused,
}: ReelCardProps) {
  const asset = getMediaAsset(reel.mediaId);
  const verseText = reel.text[translation] || reel.text.webce;
  const citation = reel.citation[translation] || reel.citation.webce;
  const isParchment = theme === 'parchment';

  const [amenBurstKey, setAmenBurstKey] = useState(0);
  const [showAmenBurst, setShowAmenBurst] = useState(false);

  const holdTimerRef = useRef<number | null>(null);
  const holdingRef = useRef(false);
  const lastTapRef = useRef(0);

  const triggerAmenBurst = useCallback(() => {
    setAmenBurstKey((k) => k + 1);
    setShowAmenBurst(true);
    window.setTimeout(() => setShowAmenBurst(false), 960);
  }, []);

  const clearHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdingRef.current) {
      holdingRef.current = false;
      onCleanViewChange(false);
    }
  }, [onCleanViewChange]);

  const handleSurfacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore interactions starting on interactive buttons/links
    if ((e.target as HTMLElement).closest('button, a')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    holdTimerRef.current = window.setTimeout(() => {
      holdingRef.current = true;
      onCleanViewChange(true);
    }, 260);
  };

  const handleSurfacePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a')) {
      clearHold();
      return;
    }

    const wasHolding = holdingRef.current;
    clearHold();
    if (wasHolding) return;

    // Double-tap anywhere on the card canvas to Amen / Like
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      lastTapRef.current = 0;
      if (!isLiked) {
        onToggleLike(reel);
      }
      triggerAmenBurst();
    } else {
      lastTapRef.current = now;
    }
  };

  // Scale serif display typography harmoniously to passage length so every Reel breathes
  const charCount = verseText.length;
  const verseSizeClass =
    charCount < 72
      ? 'text-[2.15rem] sm:text-[2.45rem] leading-[1.24]'
      : charCount < 115
        ? 'text-[1.82rem] sm:text-[2.08rem] leading-[1.32]'
        : charCount < 210
          ? 'text-[1.5rem] sm:text-[1.7rem] leading-[1.4]'
          : charCount < 320
            ? 'text-[1.3rem] sm:text-[1.44rem] leading-[1.46]'
            : 'text-[1.14rem] sm:text-[1.24rem] leading-[1.5]';

  const effectivePaused = motionPaused || cleanView;

  return (
    <article
      role="group"
      aria-roledescription="slide"
      aria-label={`${index + 1} of ${total}: ${citation}`}
      data-reel-id={reel.id}
      data-reel-index={index}
      data-verbum-theme={theme}
      className="reel-slide relative flex h-full w-full shrink-0 flex-col justify-between overflow-hidden select-none"
      style={{
        backgroundColor: 'var(--card-bg)',
        color: 'var(--card-ink)',
        ...slideStyle,
      }}
      onPointerDown={handleSurfacePointerDown}
      onPointerUp={handleSurfacePointerUp}
      onPointerCancel={clearHold}
      onPointerLeave={clearHold}
    >
      <AmbientMotionLayer
        asset={asset}
        theme={theme}
        active={active}
        nearActive={nearActive}
        paused={effectivePaused}
      />

      {/* Double-tap Amen Sacred Heart Burst */}
      {showAmenBurst && (
        <div
          key={amenBurstKey}
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          aria-hidden="true"
        >
          <div className="animate-amen-burst flex flex-col items-center gap-1.5">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#DFBE78]/25 backdrop-blur-md shadow-[0_0_48px_rgba(223,190,120,0.45)]">
              <Heart className="h-10 w-10 fill-[#F1D28A] text-[#F1D28A]" />
            </div>
            <span className="font-serif text-lg tracking-[0.2em] text-[#FCEEC9] uppercase drop-shadow">
              Amen
            </span>
          </div>
        </div>
      )}

      {/* Top safe spacer for the floating Reels header */}
      <div className="relative z-10 h-24 shrink-0" />

      {/* Center Editorial Scripture Stage */}
      <div className="relative z-10 flex flex-1 flex-col items-start justify-center pr-[4.4rem] pl-6 sm:pr-20 sm:pl-8">
        <div
          key={`${reel.id}-${translation}`}
          className="animate-verse-reveal flex max-w-[33ch] flex-col gap-4"
        >
          {/* Context / Mood Metadata Line */}
          <div
            className={`flex flex-wrap items-center gap-2 transition-opacity duration-200 ${
              cleanView ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {reel.readingLabel ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase backdrop-blur-md"
                style={{
                  backgroundColor: 'var(--card-pill-bg)',
                  borderColor: 'var(--card-pill-border)',
                  color: 'var(--card-accent)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                {reel.readingLabel}
              </span>
            ) : isDailyFeatured ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase backdrop-blur-md"
                style={{
                  backgroundColor: 'var(--card-pill-bg)',
                  borderColor: 'var(--card-pill-border)',
                  color: 'var(--card-accent)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                Daily Verse
              </span>
            ) : null}

            <span
              className="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-[0.08em] uppercase backdrop-blur-md"
              style={{
                backgroundColor: 'var(--card-pill-bg)',
                borderColor: 'var(--card-pill-border)',
                color: 'var(--card-ink-soft)',
              }}
            >
              {MOOD_LABEL[reel.mood]}
            </span>

            {reel.deuterocanonical && (
              <span
                className="inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-medium tracking-[0.1em] uppercase backdrop-blur-md"
                style={{
                  backgroundColor: 'var(--card-pill-bg)',
                  borderColor: 'var(--card-pill-border)',
                  color: 'var(--card-accent)',
                }}
              >
                73-Book Canon
              </span>
            )}
          </div>

          {/* Responsorial Psalm Refrain when inside Today's Mass */}
          {reel.responseRefrain && (
            <p
              className="font-serif text-sm italic tracking-wide"
              style={{ color: 'var(--card-accent)' }}
            >
              R/. {reel.responseRefrain}
            </p>
          )}

          {/* Main Scripture Passage */}
          <blockquote
            className={`font-serif font-medium tracking-[-0.01em] text-balance ${verseSizeClass}`}
            style={{
              color: 'var(--card-ink)',
              textShadow: isParchment
                ? 'none'
                : '0 2px 18px rgba(0, 0, 0, 0.55)',
            }}
          >
            “{verseText}”
          </blockquote>

          {/* Citation + Instant Translation Switcher */}
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <span
              className="h-[1px] w-6 shrink-0"
              style={{ backgroundColor: 'var(--card-accent)', opacity: 0.7 }}
              aria-hidden="true"
            />
            <cite
              className="not-italic text-xs font-semibold tracking-[0.16em] uppercase"
              style={{ color: 'var(--card-accent)' }}
            >
              {citation}
            </cite>

            <button
              type="button"
              onClick={onCycleTranslation}
              aria-label={`Switch Bible translation (currently ${TRANSLATION_LABELS[translation].name})`}
              className={`min-h-[28px] rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] uppercase transition hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78] ${
                cleanView ? 'opacity-0 pointer-events-none' : 'opacity-90'
              }`}
              style={{
                backgroundColor: 'var(--card-pill-bg)',
                borderColor: 'var(--card-pill-border)',
                color: 'var(--card-ink-soft)',
              }}
            >
              {TRANSLATION_LABELS[translation].short}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom 1-Line Saint / CCC Teaser Pill & Clean View Hint */}
      <div
        className={`relative z-10 flex items-end justify-between gap-3 px-5 pb-5 transition-opacity duration-200 sm:px-7 sm:pb-6 ${
          cleanView ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <button
          type="button"
          id={`teaser-${reel.id}`}
          onClick={() => onOpenContext(reel, 'wisdom')}
          className="group inline-flex min-h-[38px] max-w-[82%] items-center gap-2 rounded-full border px-3.5 py-1.5 text-left text-xs backdrop-blur-md transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78]"
          style={{
            backgroundColor: 'var(--card-pill-bg)',
            borderColor: 'var(--card-pill-border)',
            color: 'var(--card-ink)',
          }}
        >
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: 'var(--card-accent)' }}
            aria-hidden="true"
          />
          <span className="truncate font-medium tracking-wide">
            {reel.teaser}
          </span>
          <ChevronRight
            className="h-3.5 w-3.5 shrink-0 opacity-70 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </button>

        <span
          className="hidden text-[10px] tracking-[0.12em] uppercase opacity-55 sm:inline"
          style={{ color: 'var(--card-ink-soft)' }}
        >
          Hold · Clean
        </span>
      </div>

      {/* Right-Side Instagram Reels Action Rail */}
      <div
        className={`absolute right-2.5 bottom-16 z-20 flex flex-col items-center gap-3 transition-opacity duration-200 sm:right-3.5 sm:bottom-20 ${
          cleanView ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        {/* Amen / Like */}
        <button
          type="button"
          id={`like-${reel.id}`}
          onClick={() => {
            onToggleLike(reel);
            if (!isLiked) triggerAmenBurst();
          }}
          aria-label={isLiked ? `Remove Amen from ${citation}` : `Amen ${citation}`}
          aria-pressed={isLiked}
          className="group flex flex-col items-center gap-1 focus-visible:outline-none"
        >
          <span
            className="flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition group-hover:scale-105 group-active:scale-95 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#DFBE78]"
            style={{
              backgroundColor: 'var(--card-rail-bg)',
              borderColor: isLiked
                ? 'var(--card-accent)'
                : 'var(--card-pill-border)',
            }}
          >
            <Heart
              className={`h-5 w-5 transition ${
                isLiked
                  ? 'fill-[#E6B85C] text-[#E6B85C] scale-110'
                  : ''
              }`}
              style={!isLiked ? { color: 'var(--card-ink)' } : undefined}
            />
          </span>
          <span
            className="text-[10px] font-semibold tracking-wider uppercase"
            style={{
              color: isLiked ? 'var(--card-accent)' : 'var(--card-ink-soft)',
            }}
          >
            Amen
          </span>
        </button>

        {/* Save to Collections */}
        <button
          type="button"
          id={`save-${reel.id}`}
          onClick={() => onOpenSave(reel)}
          aria-label={
            isSaved
              ? `Manage collections for ${citation}`
              : `Save ${citation} to a collection`
          }
          className="group flex flex-col items-center gap-1 focus-visible:outline-none"
        >
          <span
            className="flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition group-hover:scale-105 group-active:scale-95 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#DFBE78]"
            style={{
              backgroundColor: 'var(--card-rail-bg)',
              borderColor: isSaved
                ? 'var(--card-accent)'
                : 'var(--card-pill-border)',
            }}
          >
            <Bookmark
              className={`h-5 w-5 transition ${
                isSaved ? 'fill-[#E6B85C] text-[#E6B85C]' : ''
              }`}
              style={!isSaved ? { color: 'var(--card-ink)' } : undefined}
            />
          </span>
          <span
            className="text-[10px] font-semibold tracking-wider uppercase"
            style={{
              color: isSaved ? 'var(--card-accent)' : 'var(--card-ink-soft)',
            }}
          >
            Save
          </span>
        </button>

        {/* Read Full Chapter & Context */}
        <button
          type="button"
          id={`chapter-${reel.id}`}
          onClick={() => onOpenContext(reel, 'chapter')}
          aria-label={`Read full chapter for ${citation}`}
          className="group flex flex-col items-center gap-1 focus-visible:outline-none"
        >
          <span
            className="flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition group-hover:scale-105 group-active:scale-95 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#DFBE78]"
            style={{
              backgroundColor: 'var(--card-rail-bg)',
              borderColor: 'var(--card-pill-border)',
            }}
          >
            <BookOpen className="h-5 w-5" style={{ color: 'var(--card-ink)' }} />
          </span>
          <span
            className="text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: 'var(--card-ink-soft)' }}
          >
            Read
          </span>
        </button>

        {/* Share 9:16 Card & Deep-Link */}
        <button
          type="button"
          id={`share-${reel.id}`}
          onClick={() => onOpenShare(reel)}
          aria-label={`Share ${citation}`}
          className="group flex flex-col items-center gap-1 focus-visible:outline-none"
        >
          <span
            className="flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition group-hover:scale-105 group-active:scale-95 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#DFBE78]"
            style={{
              backgroundColor: 'var(--card-rail-bg)',
              borderColor: 'var(--card-pill-border)',
            }}
          >
            <Share2 className="h-5 w-5" style={{ color: 'var(--card-ink)' }} />
          </span>
          <span
            className="text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: 'var(--card-ink-soft)' }}
          >
            Share
          </span>
        </button>

        {/* Pause / Resume Motion (WCAG 2.2.2) */}
        <button
          type="button"
          onClick={onToggleMotionPaused}
          aria-label={motionPaused ? 'Resume background motion' : 'Pause background motion'}
          className="group flex flex-col items-center gap-1 focus-visible:outline-none"
        >
          <span
            className="flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-md transition group-hover:scale-105 group-active:scale-95 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#DFBE78]"
            style={{
              backgroundColor: 'var(--card-rail-bg)',
              borderColor: 'var(--card-pill-border)',
            }}
          >
            {motionPaused ? (
              <Play className="h-4 w-4" style={{ color: 'var(--card-accent)' }} />
            ) : (
              <Pause className="h-4 w-4" style={{ color: 'var(--card-ink-soft)' }} />
            )}
          </span>
        </button>
      </div>
    </article>
  );
}
