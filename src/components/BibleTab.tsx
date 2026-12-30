'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Search,
  Sparkles,
} from 'lucide-react';
import type { BookData, CuratedReel, TranslationId } from '@/types/verbum';
import {
  CANON_BOOKS,
  CANON_BY_ID,
  fetchBook,
  fetchFullBible,
  formatCitation,
  hebrewToVulgatePsalm,
  TRANSLATION_LABELS,
} from '@/lib/canon';

interface BibleTabProps {
  translation: TranslationId;
  initialBookId?: string | null;
  initialChapter?: number | null;
  onChangeTranslation: (t: TranslationId) => void;
  onOpenVerseAsReel: (reel: CuratedReel) => void;
}

interface SearchHit {
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
}

export function BibleTab({
  translation,
  initialBookId,
  initialChapter,
  onChangeTranslation,
  onOpenVerseAsReel,
}: BibleTabProps) {
  const [filter, setFilter] = useState<'all' | 'OT' | 'deutero' | 'NT'>('all');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(
    initialBookId ?? null,
  );
  const [chapter, setChapter] = useState<number>(initialChapter ?? 1);
  const [bookData, setBookData] = useState<BookData | null>(null);
  const [loadingBook, setLoadingBook] = useState(false);

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [selectedVerseNum, setSelectedVerseNum] = useState<number | null>(null);

  useEffect(() => {
    if (initialBookId) {
      setSelectedBookId(initialBookId);
      setChapter(initialChapter ?? 1);
    }
  }, [initialBookId, initialChapter]);

  // Load selected book JSON cleanly
  useEffect(() => {
    if (!selectedBookId) return;
    let cancelled = false;
    setLoadingBook(true);
    setSelectedVerseNum(null);

    fetchBook(translation, selectedBookId)
      .then((data) => {
        if (!cancelled) {
          setBookData(data);
          setLoadingBook(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingBook(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedBookId, translation]);

  // Debounced full-73-book offline Scripture search
  useEffect(() => {
    const trimmed = query.trim().toLowerCase();
    if (trimmed.length < 3) {
      setSearchHits([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const full = await fetchFullBible(translation);
        if (cancelled) return;
        const hits: SearchHit[] = [];
        for (const meta of CANON_BOOKS) {
          const bookChs = full[meta.id];
          if (!bookChs) continue;
          const displayName =
            translation === 'drb' ? meta.drbName : meta.name;
          for (const [chKey, verses] of Object.entries(bookChs)) {
            for (const [vKey, txt] of Object.entries(verses)) {
              if (txt.toLowerCase().includes(trimmed)) {
                hits.push({
                  bookId: meta.id,
                  bookName: displayName,
                  chapter: Number(chKey),
                  verse: Number(vKey),
                  text: txt,
                });
                if (hits.length >= 40) break;
              }
            }
            if (hits.length >= 40) break;
          }
          if (hits.length >= 40) break;
        }
        if (!cancelled) {
          setSearchHits(hits);
          setSearching(false);
        }
      } catch {
        if (!cancelled) setSearching(false);
      }
    }, 260);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, translation]);

  const filteredBooks = useMemo(() => {
    return CANON_BOOKS.filter((b) => {
      if (filter === 'OT') return b.testament === 'OT';
      if (filter === 'NT') return b.testament === 'NT';
      if (filter === 'deutero') return b.deuterocanonical;
      return true;
    });
  }, [filter]);

  const groupedBooks = useMemo(() => {
    const groups: { category: string; books: typeof CANON_BOOKS }[] = [];
    for (const b of filteredBooks) {
      let existing = groups.find((g) => g.category === b.category);
      if (!existing) {
        existing = { category: b.category, books: [] };
        groups.push(existing);
      }
      existing.books.push(b);
    }
    return groups;
  }, [filteredBooks]);

  const launchVerseAsReel = async (
    bookId: string,
    ch: number,
    vNum: number,
  ) => {
    const meta = CANON_BY_ID[bookId];
    const isPsalm = bookId === 'psalms';
    const vCh = isPsalm ? hebrewToVulgatePsalm(ch) : ch;

    const [wBook, dBook, cBook] = await Promise.all([
      fetchBook('webce', bookId),
      fetchBook('drb', bookId),
      fetchBook('cpdv', bookId),
    ]);

    const wTxt = wBook.chapters[String(ch)]?.[String(vNum)] ?? '';
    const dTxt = dBook.chapters[String(vCh)]?.[String(vNum)] ?? wTxt;
    const cTxt = cBook.chapters[String(vCh)]?.[String(vNum)] ?? wTxt;

    const customReel: CuratedReel = {
      id: `${bookId}-${ch}-${vNum}`,
      bookId,
      bookName: meta?.name ?? bookId,
      testament: meta?.testament ?? 'OT',
      deuterocanonical: meta?.deuterocanonical ?? false,
      chapter: ch,
      verseStart: vNum,
      verseEnd: vNum,
      vulgateChapter: vCh,
      vulgateVerseStart: vNum,
      vulgateVerseEnd: vNum,
      mood: 'peace',
      mediaId:
        meta?.category === 'Wisdom'
          ? 'vid-candlelight'
          : meta?.testament === 'NT'
            ? 'art-cathedral-light'
            : 'vid-golden-rays',
      teaser: 'Sacred Scripture · CCC 104',
      citation: {
        webce: formatCitation(bookId, ch, vNum, vNum, 'webce'),
        drb: formatCitation(bookId, ch, vNum, vNum, 'drb'),
        cpdv: formatCitation(bookId, ch, vNum, vNum, 'cpdv'),
      },
      text: {
        webce: wTxt || dTxt,
        drb: dTxt || wTxt,
        cpdv: cTxt || wTxt,
      },
      ccc: [
        {
          paragraph: 104,
          title: 'God Speaks Gently in Sacred Scripture',
          summary:
            'In the sacred books, the Father who is in heaven comes lovingly to meet His children and talks with them.',
          vaticanUrl: 'https://www.vatican.va/archive/ENG0015/__PP.HTM',
        },
      ],
      saintQuote: {
        quote: 'Ignorance of Scripture is ignorance of Christ.',
        author: 'St. Jerome',
        title: 'Doctor of the Church',
      },
    };

    onOpenVerseAsReel(customReel);
  };

  // === Chapter Reader View ===
  if (selectedBookId) {
    const meta = CANON_BY_ID[selectedBookId];
    const totalChapters = meta?.chapters[translation] ?? 1;
    const chapterNumbers = Array.from({ length: totalChapters }, (_, i) => i + 1);
    const versesMap = bookData?.chapters[String(chapter)] ?? null;

    return (
      <div className="verbum-scroll h-full w-full overflow-y-auto px-4 pt-4 pb-28 sm:px-6 md:pt-7">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DFBE78]/18 bg-[#14110E]/92 px-3.5 py-2.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setSelectedBookId(null)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-[#E8DAC0] hover:bg-white/8"
            >
              <ArrowLeft className="h-4 w-4" />
              73 Books
            </button>

            <div className="flex items-center gap-2">
              <h1 className="font-serif text-lg font-semibold text-[#FAF5EA]">
                {bookData?.name ?? meta?.name}
              </h1>
              <select
                aria-label="Select chapter"
                value={chapter}
                onChange={(e) => setChapter(Number(e.target.value))}
                className="min-h-[32px] rounded-full border border-[#DFBE78]/25 bg-[#1E1914] px-3 text-xs font-semibold text-[#DFBE78] focus:outline-none"
              >
                {chapterNumbers.map((n) => (
                  <option key={n} value={n}>
                    Ch. {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-0.5 rounded-full border border-white/10 bg-black/30 p-0.5">
              {(['webce', 'drb', 'cpdv'] as TranslationId[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onChangeTranslation(t)}
                  className={`min-h-[26px] rounded-full px-2 text-[10px] font-semibold uppercase ${
                    translation === t
                      ? 'bg-[#DFBE78] text-[#17120B]'
                      : 'text-[#AEA28E] hover:text-white'
                  }`}
                >
                  {TRANSLATION_LABELS[t].short}
                </button>
              ))}
            </div>
          </div>

          <p className="px-1 text-xs text-[#A89C89]">
            Tap any verse to open it as an animated Reel card or copy it.
          </p>

          {loadingBook && (
            <div className="space-y-3 py-6">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-6 animate-pulse rounded-lg bg-white/8"
                />
              ))}
            </div>
          )}

          {!loadingBook && versesMap && (
            <div className="space-y-2">
              {Object.entries(versesMap)
                .sort((a, b) => Number(a[0]) - Number(b[0]))
                .map(([vKey, txt]) => {
                  const vNum = Number(vKey);
                  const active = selectedVerseNum === vNum;
                  const cKey = `${selectedBookId}-${chapter}-${vNum}`;
                  return (
                    <div
                      key={vKey}
                      className={`rounded-2xl border px-3.5 py-2.5 transition ${
                        active
                          ? 'border-[#DFBE78]/40 bg-[#DFBE78]/10'
                          : 'border-transparent hover:bg-white/4'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedVerseNum(active ? null : vNum)
                        }
                        className="w-full text-left font-serif text-[1.12rem] leading-relaxed text-[#F5EFE2]"
                      >
                        <sup className="mr-1.5 font-sans text-[10px] font-semibold text-[#DFBE78]">
                          {vNum}
                        </sup>
                        {txt}
                      </button>

                      {active && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-[#DFBE78]/15 pt-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              launchVerseAsReel(selectedBookId, chapter, vNum)
                            }
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-[#DFBE78] px-3.5 text-[11px] font-semibold text-[#17120B] hover:bg-[#ECD08D]"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            Open as Reel Card
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const cit = formatCitation(
                                selectedBookId,
                                chapter,
                                vNum,
                                vNum,
                                translation,
                              );
                              await navigator.clipboard?.writeText(
                                `“${txt}” — ${cit} (${TRANSLATION_LABELS[translation].short})`,
                              );
                              setCopiedKey(cKey);
                              window.setTimeout(() => setCopiedKey(null), 1800);
                            }}
                            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-[11px] font-medium text-[#E8DEC9]"
                          >
                            {copiedKey === cKey ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#DFBE78]" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Copy Verse
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}

          {/* Prev / Next Chapter Bar */}
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              disabled={chapter <= 1}
              onClick={() => setChapter((c) => Math.max(1, c - 1))}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-[#1B1713] px-4 text-xs font-semibold text-[#ECE3D3] disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous Chapter
            </button>
            <span className="text-xs text-[#A89C89]">
              {chapter} / {totalChapters}
            </span>
            <button
              type="button"
              disabled={chapter >= totalChapters}
              onClick={() =>
                setChapter((c) => Math.min(totalChapters, c + 1))
              }
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-[#1B1713] px-4 text-xs font-semibold text-[#ECE3D3] disabled:opacity-35"
            >
              Next Chapter
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // === 73-Book Canon Directory + Full-Text Offline Search ===
  return (
    <div className="verbum-scroll h-full w-full overflow-y-auto px-4 pt-5 pb-28 sm:px-6 md:pt-8">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#DFBE78] uppercase">
              Complete Roman Catholic Canon
            </p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-[#FAF5EA]">
              The 73 Books of Scripture
            </h1>
          </div>

          <div className="inline-flex items-center gap-1 rounded-full border border-[#DFBE78]/20 bg-[#181410] p-1">
            {(['webce', 'drb', 'cpdv'] as TranslationId[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onChangeTranslation(t)}
                aria-pressed={translation === t}
                className={`min-h-[30px] rounded-full px-3 text-[11px] font-semibold uppercase transition ${
                  translation === t
                    ? 'bg-[#DFBE78] text-[#17120B]'
                    : 'text-[#B8AC98] hover:text-[#FAF5EA]'
                }`}
              >
                {TRANSLATION_LABELS[t].short}
              </button>
            ))}
          </div>
        </header>

        {/* Instant Offline Full-Bible Search */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#A89C89]"
            aria-hidden="true"
          />
          <input
            type="search"
            id="bible-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search all 73 books in ${TRANSLATION_LABELS[translation].short} (e.g., shepherd, peace, mercy, Mary)...`}
            aria-label="Search all 73 Roman Catholic Bible books"
            className="min-h-[46px] w-full rounded-2xl border border-[#DFBE78]/22 bg-[#171411] pr-4 pl-11 text-sm text-[#FAF5EA] placeholder:text-[#8E8371] focus:border-[#DFBE78] focus:outline-none"
          />
        </div>

        {/* Search Results */}
        {query.trim().length >= 3 ? (
          <section aria-label="Scripture search results" className="space-y-3">
            <p className="text-xs text-[#AEA28E]">
              {searching
                ? 'Searching all 73 books...'
                : `Found ${searchHits.length}${searchHits.length === 40 ? '+' : ''} passages matching “${query.trim()}”`}
            </p>
            {searchHits.map((hit) => (
              <div
                key={`${hit.bookId}-${hit.chapter}-${hit.verse}`}
                className="rounded-2xl border border-white/10 bg-[#171411] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wider text-[#DFBE78] uppercase">
                    {hit.bookName} {hit.chapter}:{hit.verse}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        launchVerseAsReel(hit.bookId, hit.chapter, hit.verse)
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-[#DFBE78]/16 px-2.5 py-1 text-[11px] font-semibold text-[#F1D592] hover:bg-[#DFBE78]/26"
                    >
                      <Sparkles className="h-3 w-3" />
                      Reel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBookId(hit.bookId);
                        setChapter(hit.chapter);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-white/12 px-2.5 py-1 text-[11px] font-medium text-[#E4DAC7] hover:bg-white/8"
                    >
                      <BookOpen className="h-3 w-3" />
                      Chapter
                    </button>
                  </div>
                </div>
                <p className="mt-2 font-serif text-base leading-relaxed text-[#F4ECE0]">
                  {hit.text}
                </p>
              </div>
            ))}
          </section>
        ) : (
          <>
            {/* Canon Filter Pills */}
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              {(
                [
                  { id: 'all', label: 'All 73 Books' },
                  { id: 'OT', label: 'Old Testament (46)' },
                  { id: 'deutero', label: 'Deuterocanonical (7)' },
                  { id: 'NT', label: 'New Testament (27)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  aria-pressed={filter === tab.id}
                  className={`min-h-[34px] shrink-0 rounded-full border px-3.5 text-xs font-semibold transition ${
                    filter === tab.id
                      ? 'border-[#DFBE78] bg-[#DFBE78] text-[#17120B]'
                      : 'border-white/12 bg-[#171411] text-[#D1C6B2] hover:border-[#DFBE78]/35'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Grouped Book Grid */}
            <div className="space-y-6">
              {groupedBooks.map((group) => (
                <section key={group.category} className="space-y-2.5">
                  <h2 className="text-[11px] font-semibold tracking-[0.16em] text-[#A89C89] uppercase">
                    {group.category}
                  </h2>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {group.books.map((book) => {
                      const title =
                        translation === 'drb' ? book.drbName : book.name;
                      return (
                        <button
                          key={book.id}
                          type="button"
                          onClick={() => {
                            setSelectedBookId(book.id);
                            setChapter(1);
                          }}
                          className="group flex flex-col items-start rounded-2xl border border-white/10 bg-[#171411] p-3.5 text-left transition hover:border-[#DFBE78]/40 hover:bg-[#1E1A15]"
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="font-serif text-base font-semibold text-[#FAF5EA] group-hover:text-[#F0D594]">
                              {title}
                            </span>
                            {book.deuterocanonical && (
                              <span className="rounded-full bg-[#DFBE78]/15 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-[#EBD093] uppercase">
                                DC
                              </span>
                            )}
                          </div>
                          <span className="mt-1 text-[11px] text-[#9E9280]">
                            {book.chapters[translation]}{' '}
                            {book.chapters[translation] === 1
                              ? 'chapter'
                              : 'chapters'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
