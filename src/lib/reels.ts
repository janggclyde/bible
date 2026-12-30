import curatedData from '@/data/curated-reels.json';
import { CANON_BOOKS } from '@/lib/canon';
import type {
  CccReference,
  CuratedReel,
  MoodId,
  SaintQuote,
} from '@/types/verbum';

export const CURATED_REELS: CuratedReel[] = curatedData as CuratedReel[];

export const TOTAL_ONE_LINER_TARGET = 10000;

export const REELS_BY_ID: Record<string, CuratedReel> = Object.fromEntries(
  CURATED_REELS.map((reel) => [reel.id, reel]),
);

const FLAGSHIP_ID_SET = new Set(CURATED_REELS.map((r) => r.id));

// Runtime registry that holds the 110 flagship Reels immediately, then expands
// to all 10,044 Reels (10,000 empowering one-liners + 44 multi-verse classics)
// once /data/one-liners-10000.json hydrates.
const expandedReelsMap = new Map<string, CuratedReel>(
  CURATED_REELS.map((reel) => [reel.id, reel]),
);

let extendedReelsCache: CuratedReel[] | null = null;
let extendedReelsPromise: Promise<CuratedReel[]> | null = null;

export interface CompactOneLinersPayload {
  version: number;
  flagshipOneLiners: number;
  extendedOneLiners: number;
  totalOneLiners: number;
  moods: Exclude<MoodId, 'all' | 'oneliners'>[];
  mediaIds: string[];
  cccs: CccReference[];
  saints: SaintQuote[];
  /**
   * Tuple layout:
   * [bookIdx, chapter, verse, vulgateChapter, vulgateVerse, moodIdx, mediaIdx, cccIdx, saintIdx, webce, drb, cpdv]
   */
  items: [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    string,
    string,
    string,
  ][];
}

function shortSaintAuthor(author: string): string {
  // Compact label for single-line bottom pill (e.g., "St. Augustine of Hippo" -> "St. Augustine")
  const ofIdx = author.indexOf(' of ');
  if (ofIdx > 0 && ofIdx <= 18) return author.slice(0, ofIdx);
  if (author.length <= 20) return author;
  return author.split(' ').slice(0, 2).join(' ');
}

export function hydrateOneLinersPayload(
  payload: CompactOneLinersPayload,
): CuratedReel[] {
  const { moods, mediaIds, cccs, saints, items } = payload;
  const result = new Array<CuratedReel>(items.length);

  for (let i = 0; i < items.length; i++) {
    const [
      bookIdx,
      ch,
      v,
      vCh,
      vV,
      moodIdx,
      mediaIdx,
      cccIdx,
      saintIdx,
      wText,
      dText,
      pText,
    ] = items[i];

    const book = CANON_BOOKS[bookIdx];
    const bookId = book.id;
    const id = `${bookId}-${ch}-${v}`;
    const ccc = cccs[cccIdx];
    const saint = saints[saintIdx];
    const isPsalm = bookId === 'psalms';

    const webceCitation = isPsalm ? `Psalm ${ch}:${v}` : `${book.name} ${ch}:${v}`;
    const drbCitation = isPsalm
      ? vCh !== ch
        ? `Psalm ${vCh}:${vV} (Ps ${ch})`
        : `Psalm ${vCh}:${vV}`
      : `${book.drbName} ${vCh}:${vV}`;
    const cpdvCitation = isPsalm
      ? vCh !== ch
        ? `Psalm ${vCh}:${vV} (Ps ${ch})`
        : `Psalm ${vCh}:${vV}`
      : `${book.name} ${vCh}:${vV}`;

    result[i] = {
      id,
      bookId,
      bookName: book.name,
      testament: book.testament,
      deuterocanonical: book.deuterocanonical,
      chapter: ch,
      verseStart: v,
      verseEnd: v,
      vulgateChapter: vCh,
      vulgateVerseStart: vV,
      vulgateVerseEnd: vV,
      mood: moods[moodIdx],
      oneLiner: true,
      mediaId: mediaIds[mediaIdx],
      teaser: `${shortSaintAuthor(saint.author)} · CCC ${ccc.paragraph}`,
      citation: {
        webce: webceCitation,
        drb: drbCitation,
        cpdv: cpdvCitation,
      },
      text: {
        webce: wText,
        drb: dText,
        cpdv: pText,
      },
      ccc: [ccc],
      saintQuote: saint,
    };
  }

  return result;
}

/**
 * Loads the 9,934 extended Catholic Bible one-liners from /data/one-liners-10000.json
 * (bringing total empowering one-liners to exactly 10,000) and indexes them into
 * the runtime lookup map. Safe to call multiple times; deduplicated & cached.
 */
export async function loadExtendedOneLiners(): Promise<CuratedReel[]> {
  if (extendedReelsCache) return extendedReelsCache;
  if (extendedReelsPromise) return extendedReelsPromise;

  extendedReelsPromise = fetch('/data/one-liners-10000.json')
    .then(async (res) => {
      if (!res.ok) {
        throw new Error(`Failed to fetch one-liners catalog (${res.status})`);
      }
      const payload = (await res.json()) as CompactOneLinersPayload;
      const hydrated = hydrateOneLinersPayload(payload);
      for (let i = 0; i < hydrated.length; i++) {
        expandedReelsMap.set(hydrated[i].id, hydrated[i]);
      }
      extendedReelsCache = hydrated;
      return hydrated;
    })
    .catch((err) => {
      extendedReelsPromise = null;
      throw err;
    });

  return extendedReelsPromise;
}

/** Looks up any Reel across both flagship curated Reels and hydrated 10,000 one-liners. */
export function getReelById(id: string): CuratedReel | undefined {
  return expandedReelsMap.get(id) ?? REELS_BY_ID[id];
}

export const MOOD_OPTIONS: {
  id: MoodId;
  label: string;
  tagline: string;
}[] = [
  { id: 'all', label: 'For You', tagline: 'Empowering daily mix' },
  { id: 'oneliners', label: 'One-Liners · 10K', tagline: '10,000 bold Catholic lines' },
  { id: 'courage', label: 'Courage', tagline: 'Quiet strength' },
  { id: 'hope', label: 'Hope', tagline: 'Light for tomorrow' },
  { id: 'peace', label: 'Peace', tagline: 'Stillness & trust' },
  { id: 'kindness', label: 'Kindness', tagline: 'Mercy & charity' },
  { id: 'gratitude', label: 'Gratitude', tagline: 'Thanksgiving & praise' },
  { id: 'joy', label: 'Joy', tagline: 'Gladness of heart' },
  { id: 'comfort', label: 'Comfort', tagline: 'Healing & rest' },
];

/** Deterministic daily seed from local date prioritizing flagship empowering one-liners. */
export function getDailyFeaturedReel(date: Date = new Date()): CuratedReel {
  const oneLiners = CURATED_REELS.filter((r) => r.oneLiner);
  const pool = oneLiners.length > 0 ? oneLiners : CURATED_REELS;
  const dayKey =
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  const idx = dayKey % pool.length;
  return pool[idx];
}

/**
 * Builds the ordered Reels feed across up to 10,044 Reels (10,000 one-liners + 44 classics):
 * 1. When mood === 'all', pins today's Daily Featured empowering one-liner at index 0.
 * 2. When shuffleNonce === 0, keeps flagship hand-crafted Reels gently prioritized near the
 *    top so the opening scroll stays iconic and hydrating the full 10,000 never jumps slide 0.
 * 3. When the user taps Shuffle (shuffleNonce > 0), blends all 10,000 one-liners freely!
 */
export function buildOrderedFeed(options: {
  mood: MoodId;
  seenIds: string[];
  moodAffinity: Record<string, number>;
  priorityReelId?: string;
  sessionSeed: number;
  shuffleNonce?: number;
  allReels?: CuratedReel[];
}): CuratedReel[] {
  const {
    mood,
    seenIds,
    moodAffinity,
    priorityReelId,
    sessionSeed,
    shuffleNonce = 0,
    allReels = CURATED_REELS,
  } = options;
  const seenSet = new Set(seenIds);

  const filtered =
    mood === 'all'
      ? allReels
      : mood === 'oneliners'
        ? allReels.filter((r) => r.oneLiner)
        : allReels.filter((r) => r.mood === mood);

  const effectiveSeed = (sessionSeed + shuffleNonce * 7919) | 0;

  const hashScore = (id: string) => {
    let h = effectiveSeed;
    for (let i = 0; i < id.length; i++) {
      h = (Math.imul(31, h) + id.charCodeAt(i)) | 0;
    }
    return ((h >>> 0) % 10000) / 10000;
  };

  const len = filtered.length;
  const scored = new Array<{ reel: CuratedReel; score: number }>(len);

  for (let i = 0; i < len; i++) {
    const reel = filtered[i];
    const unseenBonus = seenSet.has(reel.id) ? 0 : 2.5;
    const affinityBonus = Math.min(1.6, (moodAffinity[reel.mood] ?? 0) * 0.28);
    const oneLinerBoost = mood === 'all' && reel.oneLiner ? 0.55 : 0;
    // Keep hand-crafted flagship Reels near the top on initial load so async hydration
    // of the remaining 9,934 one-liners preserves slide 0 without any visual jump.
    const flagshipTier =
      shuffleNonce === 0 && FLAGSHIP_ID_SET.has(reel.id) ? 4.0 : 0;
    const score =
      flagshipTier +
      unseenBonus +
      affinityBonus +
      oneLinerBoost +
      hashScore(reel.id);
    scored[i] = { reel, score };
  }

  scored.sort((a, b) => b.score - a.score);
  const ordered = new Array<CuratedReel>(len);
  for (let i = 0; i < len; i++) {
    ordered[i] = scored[i].reel;
  }

  // Pin Daily Featured empowering one-liner at index 0 for 'all' (unless user shuffled)
  if (mood === 'all' && shuffleNonce === 0) {
    const daily = getDailyFeaturedReel();
    const dailyIdx = ordered.findIndex((r) => r.id === daily.id);
    if (dailyIdx > 0) {
      ordered.splice(dailyIdx, 1);
      ordered.unshift(daily);
    }
  }

  // If arriving from a deep link (/v/[slug] or Bible jump), put that verse first
  if (priorityReelId) {
    const pIdx = ordered.findIndex((r) => r.id === priorityReelId);
    if (pIdx > 0) {
      const [found] = ordered.splice(pIdx, 1);
      ordered.unshift(found);
    } else if (pIdx === -1) {
      const lookup = getReelById(priorityReelId);
      if (lookup) ordered.unshift(lookup);
    }
  }

  return ordered;
}
