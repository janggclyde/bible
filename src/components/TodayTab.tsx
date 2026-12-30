'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Layers,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import type {
  CalendarRegion,
  CuratedReel,
  ThemeId,
  TranslationId,
} from '@/types/verbum';
import {
  CALENDAR_REGION_LABELS,
  getLiturgicalDay,
  LITURGICAL_COLOR_STYLES,
} from '@/lib/liturgy';
import {
  CANON_BY_ID,
  fetchBook,
  formatCitation,
  hebrewToVulgatePsalm,
  resolveChapterForTranslation,
  TRANSLATION_LABELS,
} from '@/lib/canon';
import { ReelsFeed } from './ReelsFeed';

interface TodayTabProps {
  calendarRegion: CalendarRegion;
  translation: TranslationId;
  theme: ThemeId;
  likedSet: Set<string>;
  savedSet: Set<string>;
  motionPaused: boolean;
  cleanView: boolean;
  onCleanViewChange: (clean: boolean) => void;
  onToggleLike: (reel: CuratedReel) => void;
  onOpenSave: (reel: CuratedReel) => void;
  onOpenContext: (reel: CuratedReel, tab: 'wisdom' | 'chapter') => void;
  onOpenShare: (reel: CuratedReel) => void;
  onCycleTranslation: () => void;
  onCycleTheme: () => void;
  onToggleMotionPaused: () => void;
  onOpenInBibleReader: (bookId: string, chapter: number) => void;
}

function addLocalDays(date: Date, delta: number): Date {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + delta);
  return d;
}

function formatReadableDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function TodayTab({
  calendarRegion,
  translation,
  theme,
  likedSet,
  savedSet,
  motionPaused,
  cleanView,
  onCleanViewChange,
  onToggleLike,
  onOpenSave,
  onOpenContext,
  onOpenShare,
  onCycleTranslation,
  onCycleTheme,
  onToggleMotionPaused,
  onOpenInBibleReader,
}: TodayTabProps) {
  const [dayOffset, setDayOffset] = useState(0);
  const [viewMode, setViewMode] = useState<'missal' | 'reels'>('missal');
  const [resolvedReels, setResolvedReels] = useState<CuratedReel[]>([]);
  const [loading, setLoading] = useState(true);

  const selectedDate = useMemo(() => {
    const now = new Date();
    return addLocalDays(now, dayOffset);
  }, [dayOffset]);

  const liturgicalDay = useMemo(
    () => getLiturgicalDay(selectedDate, calendarRegion),
    [selectedDate, calendarRegion],
  );

  const colorStyle = LITURGICAL_COLOR_STYLES[liturgicalDay.color];

  // Resolve today's Mass reading citations against all 3 bundled 73-book translations
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    async function resolveReadings() {
      const results: CuratedReel[] = [];

      for (const reading of liturgicalDay.readings) {
        const meta = CANON_BY_ID[reading.bookId];
        const isPsalm = reading.bookId === 'psalms';
        const vCh = isPsalm
          ? hebrewToVulgatePsalm(reading.chapter)
          : reading.chapter;

        const [webBook, drbBook, cpdvBook] = await Promise.all([
          fetchBook('webce', reading.bookId),
          fetchBook('drb', reading.bookId),
          fetchBook('cpdv', reading.bookId),
        ]);

        const extractRange = (
          chapters: Record<string, Record<string, string>>,
          ch: number,
          vs: number,
          ve: number,
        ) => {
          const map = chapters[String(ch)] ?? {};
          const parts: string[] = [];
          for (let v = vs; v <= ve; v++) {
            if (map[String(v)]) parts.push(map[String(v)]);
          }
          // Keep Reels excerpt crisp (max ~3 verses for swipe card) while full view reads all
          return parts.join(' ').trim();
        };

        // For Reels cards, pick a concise 1–4 verse highlight so it fits cleanly on 9:16
        const highlightEnd = Math.min(reading.verseEnd, reading.verseStart + 3);

        const webText = extractRange(
          webBook.chapters,
          reading.chapter,
          reading.verseStart,
          highlightEnd,
        );
        const drbText = extractRange(
          drbBook.chapters,
          vCh,
          reading.verseStart,
          highlightEnd,
        );
        const cpdvText = extractRange(
          cpdvBook.chapters,
          vCh,
          reading.verseStart,
          highlightEnd,
        );

        results.push({
          id: `mass-${liturgicalDay.dateISO}-${reading.label.toLowerCase().replace(/\s+/g, '-')}`,
          bookId: reading.bookId,
          bookName: meta?.name ?? reading.bookId,
          testament: meta?.testament ?? 'NT',
          deuterocanonical: meta?.deuterocanonical ?? false,
          chapter: reading.chapter,
          verseStart: reading.verseStart,
          verseEnd: reading.verseEnd,
          vulgateChapter: vCh,
          vulgateVerseStart: reading.verseStart,
          vulgateVerseEnd: reading.verseEnd,
          mood: reading.mood,
          mediaId: reading.mediaId,
          teaser: reading.teaser,
          readingLabel: reading.label,
          responseRefrain: reading.responseRefrain,
          citation: {
            webce: formatCitation(
              reading.bookId,
              reading.chapter,
              reading.verseStart,
              reading.verseEnd,
              'webce',
            ),
            drb: formatCitation(
              reading.bookId,
              reading.chapter,
              reading.verseStart,
              reading.verseEnd,
              'drb',
            ),
            cpdv: formatCitation(
              reading.bookId,
              reading.chapter,
              reading.verseStart,
              reading.verseEnd,
              'cpdv',
            ),
          },
          text: {
            webce: webText || 'Open full chapter to read this passage.',
            drb: drbText || webText,
            cpdv: cpdvText || webText,
          },
          ccc: reading.ccc,
          saintQuote: reading.saintQuote,
        });
      }

      if (!cancelled) {
        setResolvedReels(results);
        setLoading(false);
      }
    }

    resolveReadings().catch(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [liturgicalDay]);

  if (viewMode === 'reels' && resolvedReels.length > 0) {
    return (
      <div className="relative h-full w-full">
        <ReelsFeed
          reels={resolvedReels}
          showMoodBar={false}
          headerBadge="Today's Mass"
          theme={theme}
          translation={translation}
          likedSet={likedSet}
          savedSet={savedSet}
          motionPaused={motionPaused}
          cleanView={cleanView}
          onCleanViewChange={onCleanViewChange}
          onToggleLike={onToggleLike}
          onOpenSave={onOpenSave}
          onOpenContext={onOpenContext}
          onOpenShare={onOpenShare}
          onCycleTranslation={onCycleTranslation}
          onCycleTheme={onCycleTheme}
          onToggleMotionPaused={onToggleMotionPaused}
        />

        {!cleanView && (
          <button
            type="button"
            onClick={() => setViewMode('missal')}
            className="fixed top-14 left-4 z-30 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#DFBE78]/35 bg-[#15120F]/82 px-3.5 py-1 text-[11px] font-semibold text-[#F4E4C1] backdrop-blur-md transition hover:bg-[#1E1914] md:left-6 md:top-6"
          >
            <ScrollText className="h-3.5 w-3.5" />
            Back to Today’s Missal
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="verbum-scroll h-full w-full overflow-y-auto px-4 pt-5 pb-24 sm:px-6 md:pt-8">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        {/* Liturgical Day Hero Banner */}
        <header
          className="relative overflow-hidden rounded-[26px] border p-5 sm:p-6"
          style={{
            background: `linear-gradient(155deg, ${colorStyle.bg} 0%, rgba(22, 18, 14, 0.96) 100%)`,
            borderColor: colorStyle.border,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="inline-flex h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: colorStyle.hex }}
                aria-hidden="true"
              />
              <span className="text-[11px] font-semibold tracking-[0.14em] text-[#E9D7B2] uppercase">
                {liturgicalDay.season} · {colorStyle.label}
              </span>
            </div>
            <span className="rounded-full border border-white/12 bg-black/25 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-[#C8BDA9] uppercase">
              {CALENDAR_REGION_LABELS[calendarRegion].name}
            </span>
          </div>

          <h1 className="mt-3 font-serif text-2xl font-semibold leading-tight text-[#FAF5EA] sm:text-3xl">
            {liturgicalDay.title}
          </h1>

          {liturgicalDay.subtitle && (
            <p className="mt-1 text-xs font-semibold tracking-wider text-[#EBD093] uppercase">
              {liturgicalDay.subtitle}
            </p>
          )}

          <p className="mt-2.5 text-sm leading-relaxed text-[#D8CEBC]">
            {liturgicalDay.saintNote}
          </p>

          {/* Date Navigator + Mode Switch */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDayOffset((d) => d - 1)}
                aria-label="Previous day"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/25 text-[#E5DAC6] hover:bg-black/45"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setDayOffset(0)}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/12 bg-black/25 px-3 text-xs font-medium text-[#F4ECE0]"
              >
                <Calendar className="h-3.5 w-3.5 text-[#DFBE78]" />
                {formatReadableDate(selectedDate)}
              </button>
              <button
                type="button"
                onClick={() => setDayOffset((d) => d + 1)}
                aria-label="Next day"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/25 text-[#E5DAC6] hover:bg-black/45"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              id="today-swipe-reels-btn"
              onClick={() => setViewMode('reels')}
              disabled={loading || resolvedReels.length === 0}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-[#DFBE78] px-4 text-xs font-semibold text-[#17120B] transition hover:bg-[#ECD08D] disabled:opacity-50"
            >
              <Layers className="h-3.5 w-3.5" />
              Swipe Today’s Readings as Reels
            </button>
          </div>
        </header>

        {/* Cycle & Translation Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <p className="text-xs text-[#AEA28E]">
            {liturgicalDay.rank} · {liturgicalDay.sundayCycle} ·{' '}
            {liturgicalDay.weekdayCycle}
          </p>
          <button
            type="button"
            onClick={onCycleTranslation}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFBE78]/25 bg-[#1B1713] px-3 py-1 text-[11px] font-semibold text-[#DFBE78] hover:bg-[#241F19]"
          >
            Translation: {TRANSLATION_LABELS[translation].short}
          </button>
        </div>

        {/* Daily Mass Readings Cards */}
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-3xl border border-white/8 bg-[#171411]"
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {resolvedReels.map((reading) => {
              const resolvedCh = resolveChapterForTranslation(
                reading.bookId,
                reading.chapter,
                translation,
              );
              return (
                <article
                  key={reading.id}
                  className="rounded-[24px] border border-[#DFBE78]/15 bg-[#171411] p-5 transition hover:border-[#DFBE78]/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#DFBE78] uppercase">
                      <Sparkles className="h-3.5 w-3.5" />
                      {reading.readingLabel}
                    </span>
                    <span className="text-xs font-medium text-[#BFB39F]">
                      {reading.citation[translation]}
                    </span>
                  </div>

                  {reading.responseRefrain && (
                    <p className="mt-2.5 rounded-xl border border-[#DFBE78]/18 bg-[#DFBE78]/8 px-3.5 py-2 font-serif text-sm italic text-[#F2DCAA]">
                      R/. {reading.responseRefrain}
                    </p>
                  )}

                  <blockquote className="mt-3 font-serif text-lg leading-relaxed text-[#FAF5EA]">
                    “{reading.text[translation]}”
                  </blockquote>

                  <p className="mt-3 text-xs italic text-[#B3A793]">
                    “{reading.saintQuote.quote}” — {reading.saintQuote.author}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/8 pt-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenContext(reading, 'chapter')}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3.5 text-xs font-medium text-[#ECE3D3] hover:bg-white/10"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[#DFBE78]" />
                      Read Full Chapter ({resolvedCh})
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenContext(reading, 'wisdom')}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3.5 text-xs font-medium text-[#ECE3D3] hover:bg-white/10"
                    >
                      CCC & Reflection
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenInBibleReader(reading.bookId, reading.chapter)
                      }
                      className="ml-auto text-xs font-semibold text-[#DFBE78] hover:underline"
                    >
                      Open in Bible →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
