import type {
  MoodId,
  SavedCollection,
  UserPreferences,
} from '@/types/verbum';

const KEYS = {
  prefs: 'verbum:prefs:v1',
  likes: 'verbum:likes:v1',
  collections: 'verbum:collections:v1',
  seen: 'verbum:seen:v1',
  moodAffinity: 'verbum:mood-affinity:v1',
} as const;

export const DEFAULT_PREFS: UserPreferences = {
  translation: 'webce',
  theme: 'classical',
  calendarRegion: 'philippines',
  motionPaused: false,
};

export const DEFAULT_COLLECTIONS: SavedCollection[] = [
  {
    id: 'morning-prayer',
    name: 'Morning Prayer',
    reelIds: ['psalm-118-24', 'lamentations-3-22-23'],
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'peace-and-strength',
    name: 'Peace & Strength',
    reelIds: ['psalm-23-1-3', 'philippians-4-6-7'],
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadPreferences(): UserPreferences {
  const stored = safeRead<Partial<UserPreferences>>(KEYS.prefs, {});
  return { ...DEFAULT_PREFS, ...stored };
}

export function savePreferences(prefs: UserPreferences): void {
  safeWrite(KEYS.prefs, prefs);
}

export function loadLikedIds(): string[] {
  return safeRead<string[]>(KEYS.likes, []);
}

export function saveLikedIds(ids: string[]): void {
  safeWrite(KEYS.likes, ids);
}

export function loadCollections(): SavedCollection[] {
  const stored = safeRead<SavedCollection[] | null>(KEYS.collections, null);
  if (!stored || !Array.isArray(stored) || stored.length === 0) {
    return DEFAULT_COLLECTIONS;
  }
  return stored;
}

export function saveCollections(collections: SavedCollection[]): void {
  safeWrite(KEYS.collections, collections);
}

export function loadSeenIds(): string[] {
  return safeRead<string[]>(KEYS.seen, []);
}

export function recordSeenId(id: string): void {
  const current = loadSeenIds();
  const next = [id, ...current.filter((x) => x !== id)].slice(0, 48);
  safeWrite(KEYS.seen, next);
}

export function loadMoodAffinity(): Record<string, number> {
  return safeRead<Record<string, number>>(KEYS.moodAffinity, {});
}

export function boostMoodAffinity(
  mood: Exclude<MoodId, 'all' | 'oneliners'>,
  delta = 1,
): void {
  const current = loadMoodAffinity();
  current[mood] = Math.max(0, (current[mood] ?? 0) + delta);
  safeWrite(KEYS.moodAffinity, current);
}
