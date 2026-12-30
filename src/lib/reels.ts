import curatedData from '@/data/curated-reels.json';
import type { CuratedReel, MoodId } from '@/types/verbum';

export const CURATED_REELS: CuratedReel[] = curatedData as CuratedReel[];

export const REELS_BY_ID: Record<string, CuratedReel> = Object.fromEntries(
  CURATED_REELS.map((reel) => [reel.id, reel]),
);

export const MOOD_OPTIONS: {
  id: MoodId;
  label: string;
  tagline: string;
}[] = [
  { id: 'all', label: 'For You', tagline: 'Uplifting daily mix' },
  { id: 'hope', label: 'Hope', tagline: 'Light for tomorrow' },
  { id: 'peace', label: 'Peace', tagline: 'Stillness & trust' },
  { id: 'kindness', label: 'Kindness', tagline: 'Mercy & charity' },
  { id: 'courage', label: 'Courage', tagline: 'Quiet strength' },
  { id: 'gratitude', label: 'Gratitude', tagline: 'Thanksgiving & praise' },
  { id: 'joy', label: 'Joy', tagline: 'Gladness of heart' },
  { id: 'comfort', label: 'Comfort', tagline: 'Healing & rest' },
];

/** Deterministic daily seed from local date so everyone gets a cohesive Daily Featured Verse. */
export function getDailyFeaturedReel(date: Date = new Date()): CuratedReel {
  const dayKey =
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  const idx = dayKey % CURATED_REELS.length;
  return CURATED_REELS[idx];
}

/**
 * Builds the "Fresh daily mix":
 * 1. When mood === 'all', pins today's Daily Featured Verse first (unless opening a deep-linked verse).
 * 2. Places unseen verses ahead of recently seen ones so refreshes feel fresh.
 * 3. Gently boosts moods the reader has liked/saved.
 */
export function buildOrderedFeed(options: {
  mood: MoodId;
  seenIds: string[];
  moodAffinity: Record<string, number>;
  priorityReelId?: string;
  sessionSeed: number;
}): CuratedReel[] {
  const { mood, seenIds, moodAffinity, priorityReelId, sessionSeed } = options;
  const seenSet = new Set(seenIds);

  const filtered =
    mood === 'all'
      ? [...CURATED_REELS]
      : CURATED_REELS.filter((r) => r.mood === mood);

  // Deterministic pseudo-random shuffle seeded per session for consistent ordering within a scroll
  const hashScore = (id: string) => {
    let h = sessionSeed;
    for (let i = 0; i < id.length; i++) {
      h = (Math.imul(31, h) + id.charCodeAt(i)) | 0;
    }
    return ((h >>> 0) % 1000) / 1000;
  };

  const scored = filtered.map((reel) => {
    const unseenBonus = seenSet.has(reel.id) ? 0 : 2.5;
    const affinityBonus = Math.min(1.6, (moodAffinity[reel.mood] ?? 0) * 0.28);
    const score = unseenBonus + affinityBonus + hashScore(reel.id);
    return { reel, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const ordered = scored.map((s) => s.reel);

  // Pin Daily Featured Verse at index 0 for the main 'all' feed
  if (mood === 'all') {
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
    } else if (pIdx === -1 && REELS_BY_ID[priorityReelId]) {
      ordered.unshift(REELS_BY_ID[priorityReelId]);
    }
  }

  return ordered;
}
