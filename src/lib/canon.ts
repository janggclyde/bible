import canonMeta from '@/data/canon-meta.json';
import type { BookData, BookMeta, TranslationId } from '@/types/verbum';

export const CANON_BOOKS: BookMeta[] = canonMeta as BookMeta[];

export const CANON_BY_ID: Record<string, BookMeta> = Object.fromEntries(
  CANON_BOOKS.map((book) => [book.id, book]),
);

export const TRANSLATION_LABELS: Record<
  TranslationId,
  { short: string; name: string; tagline: string }
> = {
  webce: {
    short: 'WEB-CE',
    name: 'World English Bible (Catholic)',
    tagline: 'Modern, clear 73-book public-domain English',
  },
  drb: {
    short: 'DRB',
    name: 'Douay-Rheims (Challoner)',
    tagline: 'Classic traditional Catholic English from the Vulgate',
  },
  cpdv: {
    short: 'CPDV',
    name: 'Catholic Public Domain Version',
    tagline: 'Contemporary English translated from the Latin Vulgate',
  },
};

/**
 * Converts Hebrew/Modern Liturgical Psalm numbers (WEB-CE) to
 * Septuagint/Vulgate Psalm numbers used in Douay-Rheims and CPDV.
 */
export function hebrewToVulgatePsalm(chapter: number): number {
  if (chapter <= 8) return chapter;
  if (chapter === 9 || chapter === 10) return 9;
  if (chapter >= 11 && chapter <= 113) return chapter - 1;
  if (chapter === 114 || chapter === 115) return 113;
  if (chapter === 116) return 114;
  if (chapter >= 117 && chapter <= 146) return chapter - 1;
  if (chapter === 147) return 146;
  return chapter;
}

export function resolveChapterForTranslation(
  bookId: string,
  hebrewChapter: number,
  translation: TranslationId,
): number {
  if (bookId === 'psalms' && (translation === 'drb' || translation === 'cpdv')) {
    return hebrewToVulgatePsalm(hebrewChapter);
  }
  return hebrewChapter;
}

export function getBookDisplayName(
  bookId: string,
  translation: TranslationId,
): string {
  const meta = CANON_BY_ID[bookId];
  if (!meta) return bookId;
  return translation === 'drb' ? meta.drbName : meta.name;
}

export function formatCitation(
  bookId: string,
  chapter: number,
  verseStart: number,
  verseEnd: number,
  translation: TranslationId,
): string {
  const name = getBookDisplayName(bookId, translation);
  const resolvedCh = resolveChapterForTranslation(bookId, chapter, translation);
  const range = verseStart === verseEnd ? `${verseStart}` : `${verseStart}–${verseEnd}`;
  if (bookId === 'psalms') {
    if (resolvedCh !== chapter) {
      return `Psalm ${resolvedCh}:${range} (Ps ${chapter})`;
    }
    return `Psalm ${resolvedCh}:${range}`;
  }
  return `${name} ${resolvedCh}:${range}`;
}

const bookCache = new Map<string, BookData>();
const fullBibleCache = new Map<
  TranslationId,
  Record<string, Record<string, Record<string, string>>>
>();

export async function fetchBook(
  translation: TranslationId,
  bookId: string,
): Promise<BookData> {
  const key = `${translation}:${bookId}`;
  const cached = bookCache.get(key);
  if (cached) return cached;

  const res = await fetch(`/data/bibles/${translation}/${bookId}.json`);
  if (!res.ok) {
    throw new Error(`Unable to load ${bookId} (${translation})`);
  }
  const data = (await res.json()) as BookData;
  bookCache.set(key, data);
  return data;
}

export async function fetchFullBible(
  translation: TranslationId,
): Promise<Record<string, Record<string, Record<string, string>>>> {
  const cached = fullBibleCache.get(translation);
  if (cached) return cached;

  const res = await fetch(`/data/bibles/${translation}/full.json`);
  if (!res.ok) {
    throw new Error(`Unable to load full ${translation} Bible`);
  }
  const data = (await res.json()) as Record<
    string,
    Record<string, Record<string, string>>
  >;
  fullBibleCache.set(translation, data);
  return data;
}
