'use client';

import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  Image as ImageIcon,
  Sparkles,
  X,
} from 'lucide-react';
import type { BookData, CuratedReel, TranslationId } from '@/types/verbum';
import {
  fetchBook,
  resolveChapterForTranslation,
  TRANSLATION_LABELS,
} from '@/lib/canon';
import { getMediaAsset } from '@/lib/media';

interface ContextSheetProps {
  reel: CuratedReel | null;
  initialTab: 'wisdom' | 'chapter';
  translation: TranslationId;
  onChangeTranslation: (t: TranslationId) => void;
  onClose: () => void;
  onOpenInBibleReader: (bookId: string, chapter: number) => void;
}

export function ContextSheet({
  reel,
  initialTab,
  translation,
  onChangeTranslation,
  onClose,
  onOpenInBibleReader,
}: ContextSheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const highlightRef = useRef<HTMLParagraphElement | null>(null);

  const [tab, setTab] = useState<'wisdom' | 'chapter'>(initialTab);
  const [bookData, setBookData] = useState<BookData | null>(null);
  const [loadingChapter, setLoadingChapter] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, reel?.id]);

  // Open / close native modal <dialog> with Safari light-dismiss fallback (Modern Web Guidance)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (reel) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [reel]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onDialogClose = () => onClose();
    dialog.addEventListener('close', onDialogClose);

    // Fallback for browsers without closedby="any" support
    let clickHandler: ((ev: MouseEvent) => void) | null = null;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      clickHandler = (event: MouseEvent) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) dialog.close();
      };
      dialog.addEventListener('click', clickHandler);
    }

    return () => {
      dialog.removeEventListener('close', onDialogClose);
      if (clickHandler) dialog.removeEventListener('click', clickHandler);
    };
  }, [onClose]);

  // Fetch full book chapter dynamically whenever Chapter tab is active
  useEffect(() => {
    if (!reel || tab !== 'chapter') return;
    let cancelled = false;
    setLoadingChapter(true);

    fetchBook(translation, reel.bookId)
      .then((data) => {
        if (!cancelled) {
          setBookData(data);
          setLoadingChapter(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingChapter(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reel, tab, translation]);

  // Scroll straight to highlighted verse once chapter loads
  useEffect(() => {
    if (tab === 'chapter' && bookData && highlightRef.current) {
      window.setTimeout(() => {
        highlightRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 90);
    }
  }, [tab, bookData, reel?.id, translation]);

  const asset = reel ? getMediaAsset(reel.mediaId) : null;
  const resolvedChapter = reel
    ? resolveChapterForTranslation(reel.bookId, reel.chapter, translation)
    : 1;

  const isVulgatePsalm =
    reel?.bookId === 'psalms' &&
    (translation === 'drb' || translation === 'cpdv');

  const hlStart = reel
    ? isVulgatePsalm
      ? reel.vulgateVerseStart
      : reel.verseStart
    : 1;
  const hlEnd = reel
    ? isVulgatePsalm
      ? reel.vulgateVerseEnd
      : reel.verseEnd
    : 1;

  const chapterVerses =
    bookData?.chapters[String(resolvedChapter)] ?? null;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="context-sheet-title"
      className="verbum-dialog fixed inset-x-0 bottom-0 top-auto z-50 mx-auto w-full max-w-xl md:inset-y-6 md:my-auto md:max-h-[88dvh]"
    >
      {reel && (
        <div className="flex max-h-[86dvh] flex-col overflow-hidden rounded-t-[28px] border border-[#DFBE78]/20 bg-[#15120F] text-[#F7F1E4] shadow-2xl md:max-h-[88dvh] md:rounded-[28px]">
          {/* Drag handle & Header */}
          <div className="flex flex-col border-b border-[#DFBE78]/12 px-5 pt-3 pb-3.5">
            <div
              className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#DFBE78]/25 md:hidden"
              aria-hidden="true"
            />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DFBE78] uppercase">
                  {reel.citation[translation]}
                </p>
                <h2
                  id="context-sheet-title"
                  className="mt-0.5 font-serif text-xl font-semibold text-[#FAF5EA]"
                >
                  Scripture Context & Tradition
                </h2>
              </div>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close Scripture Context"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DFBE78]/20 bg-white/5 text-[#E5DAC6] transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Sheet Tabs + Translation Switcher */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Context sections"
                className="inline-flex rounded-full border border-[#DFBE78]/18 bg-black/35 p-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'wisdom'}
                  onClick={() => setTab('wisdom')}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    tab === 'wisdom'
                      ? 'bg-[#DFBE78] text-[#17120B]'
                      : 'text-[#C8BDA9] hover:text-[#FAF5EA]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  CCC & Saints
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'chapter'}
                  onClick={() => setTab('chapter')}
                  className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    tab === 'chapter'
                      ? 'bg-[#DFBE78] text-[#17120B]'
                      : 'text-[#C8BDA9] hover:text-[#FAF5EA]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Full Chapter
                </button>
              </div>

              <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-0.5">
                {(['webce', 'drb', 'cpdv'] as TranslationId[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onChangeTranslation(t)}
                    aria-pressed={translation === t}
                    className={`min-h-[28px] rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase transition ${
                      translation === t
                        ? 'bg-[#DFBE78]/25 text-[#F4DDA5]'
                        : 'text-[#A99E8B] hover:text-[#FAF5EA]'
                    }`}
                  >
                    {TRANSLATION_LABELS[t].short}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="verbum-scroll flex-1 overflow-y-auto px-5 py-5">
            {tab === 'wisdom' ? (
              <div className="flex flex-col gap-5">
                {/* Passage in Active Translation */}
                <div className="rounded-2xl border border-[#DFBE78]/18 bg-[#1C1814] p-4">
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DFBE78] uppercase">
                    {TRANSLATION_LABELS[translation].name}
                  </p>
                  <blockquote className="mt-2 font-serif text-lg leading-relaxed text-[#FAF5EA]">
                    “{reel.text[translation]}”
                  </blockquote>
                </div>

                {/* Saint / Church Father Quote */}
                <div className="rounded-2xl border border-[#DFBE78]/15 bg-[#1A1612] p-4">
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-[#DFBE78] uppercase">
                    Voice of the Saints
                  </p>
                  <blockquote className="mt-2 font-serif text-[1.12rem] italic leading-relaxed text-[#F5EFE2]">
                    “{reel.saintQuote.quote}”
                  </blockquote>
                  <p className="mt-2.5 text-xs font-semibold text-[#DFBE78]">
                    — {reel.saintQuote.author}
                    <span className="ml-1.5 font-normal text-[#B8AC98]">
                      · {reel.saintQuote.title}
                    </span>
                  </p>
                </div>

                {/* Catechism of the Catholic Church Cross-References */}
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-[11px] font-semibold tracking-[0.14em] text-[#C8BDA9] uppercase">
                    Catechism of the Catholic Church
                  </h3>
                  {reel.ccc.map((item) => (
                    <div
                      key={item.paragraph}
                      className="rounded-2xl border border-white/10 bg-[#1B1713] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#DFBE78]/16 px-2.5 py-0.5 text-[11px] font-semibold text-[#F0D594]">
                          CCC {item.paragraph}
                        </span>
                        <a
                          href={item.vaticanUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#DFBE78] hover:underline"
                        >
                          Vatican.va
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                      <p className="mt-2 font-serif text-base font-semibold text-[#FAF5EA]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#C9BFA9]">
                        {item.summary}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Artwork Provenance */}
                {asset && (
                  <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#191511] p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#DFBE78]/12 text-[#DFBE78]">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#FAF5EA]">
                        {asset.title}
                      </p>
                      <p className="truncate text-[11px] text-[#AEA28E]">
                        {asset.artist} · {asset.year}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 pb-1">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#FAF5EA]">
                      {bookData?.name ?? reel.bookName} · Chapter {resolvedChapter}
                    </h3>
                    {isVulgatePsalm && resolvedChapter !== reel.chapter && (
                      <p className="text-[11px] text-[#B8AC98]">
                        Traditional Vulgate Psalm {resolvedChapter} (Modern Psalm {reel.chapter})
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      dialogRef.current?.close();
                      onOpenInBibleReader(reel.bookId, reel.chapter);
                    }}
                    className="rounded-full border border-[#DFBE78]/30 px-3 py-1 text-[11px] font-semibold text-[#DFBE78] transition hover:bg-[#DFBE78]/10"
                  >
                    Full Bible View
                  </button>
                </div>

                {loadingChapter && (
                  <div className="space-y-2.5 py-6">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-white/10" />
                    <div className="h-4 w-full animate-pulse rounded bg-white/10" />
                    <div className="h-4 w-5/6 animate-pulse rounded bg-white/10" />
                  </div>
                )}

                {!loadingChapter && chapterVerses && (
                  <div className="space-y-2.5">
                    {Object.entries(chapterVerses)
                      .sort((a, b) => Number(a[0]) - Number(b[0]))
                      .map(([vNumStr, txt]) => {
                        const vNum = Number(vNumStr);
                        const isHighlighted = vNum >= hlStart && vNum <= hlEnd;
                        return (
                          <p
                            key={vNumStr}
                            ref={vNum === hlStart ? highlightRef : undefined}
                            className={`rounded-xl px-3 py-2 font-serif text-[1.08rem] leading-relaxed transition ${
                              isHighlighted
                                ? 'border border-[#DFBE78]/35 bg-[#DFBE78]/14 text-[#FFF9EC]'
                                : 'text-[#DDD3C1]'
                            }`}
                          >
                            <sup className="mr-1.5 font-sans text-[10px] font-semibold text-[#DFBE78]">
                              {vNum}
                            </sup>
                            {txt}
                          </p>
                        );
                      })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
