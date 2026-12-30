export type TranslationId = 'webce' | 'drb' | 'cpdv';

export type ThemeId = 'classical' | 'dark' | 'parchment';

export type CalendarRegion = 'philippines' | 'general' | 'usa';

export type MoodId =
  | 'all'
  | 'oneliners'
  | 'hope'
  | 'peace'
  | 'kindness'
  | 'courage'
  | 'gratitude'
  | 'joy'
  | 'comfort';

export type NavTab = 'reels' | 'today' | 'bible' | 'saved';

export type LiturgicalColor = 'white' | 'red' | 'green' | 'violet' | 'rose';

export interface BookMeta {
  id: string;
  name: string;
  drbName: string;
  abbrev: string;
  testament: 'OT' | 'NT';
  category: string;
  deuterocanonical: boolean;
  chapters: Record<TranslationId, number>;
}

export interface BookData {
  id: string;
  name: string;
  catholicName: string;
  chapters: Record<string, Record<string, string>>;
}

export interface CccReference {
  paragraph: number;
  title: string;
  summary: string;
  vaticanUrl: string;
}

export interface SaintQuote {
  quote: string;
  author: string;
  title: string;
}

export interface CuratedReel {
  id: string;
  bookId: string;
  bookName: string;
  testament: 'OT' | 'NT';
  deuterocanonical: boolean;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  vulgateChapter: number;
  vulgateVerseStart: number;
  vulgateVerseEnd: number;
  mood: Exclude<MoodId, 'all' | 'oneliners'>;
  oneLiner?: boolean;
  mediaId: string;
  teaser: string;
  citation: Record<TranslationId, string>;
  text: Record<TranslationId, string>;
  ccc: CccReference[];
  saintQuote: SaintQuote;
  /** Optional subtitle used for Daily Mass Readings cards */
  readingLabel?: string;
  /** Optional responsorial psalm refrain */
  responseRefrain?: string;
}

export interface SavedCollection {
  id: string;
  name: string;
  reelIds: string[];
  createdAt: string;
}

export interface UserPreferences {
  translation: TranslationId;
  theme: ThemeId;
  calendarRegion: CalendarRegion;
  motionPaused: boolean;
}

export interface MassReadingRef {
  label: 'First Reading' | 'Responsorial Psalm' | 'Second Reading' | 'Gospel';
  bookId: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  responseRefrain?: string;
  mood: Exclude<MoodId, 'all' | 'oneliners'>;
  mediaId: string;
  teaser: string;
  ccc: CccReference[];
  saintQuote: SaintQuote;
}

export interface LiturgicalDayInfo {
  dateISO: string;
  region: CalendarRegion;
  season:
    | 'Advent'
    | 'Christmas'
    | 'Lent'
    | 'Paschal Triduum'
    | 'Easter'
    | 'Ordinary Time';
  color: LiturgicalColor;
  rank: 'Solemnity' | 'Feast' | 'Memorial' | 'Optional Memorial' | 'Feria' | 'Sunday';
  title: string;
  subtitle?: string;
  saintNote?: string;
  sundayCycle: 'Year A' | 'Year B' | 'Year C';
  weekdayCycle: 'Year I' | 'Year II';
  readings: MassReadingRef[];
}

export interface MediaAsset {
  id: string;
  kind: 'video' | 'art';
  title: string;
  artist?: string;
  year?: string;
  src: string;
  poster?: string;
  /** Ambient gradient tint used as seamless fallback and desktop backdrop */
  accentFrom: string;
  accentTo: string;
  /** Motion direction preset for Ken Burns drift */
  driftPreset: 'zoom-in-up' | 'zoom-in-left' | 'pan-right' | 'float-slow';
  /** Particle atmosphere preset */
  atmosphere: 'gold-motes' | 'candle-glow' | 'sunbeams' | 'still-water' | 'stained-light';
}
