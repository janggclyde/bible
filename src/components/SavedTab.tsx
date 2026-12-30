'use client';

import { useState } from 'react';
import {
  Bookmark,
  Calendar,
  FolderPlus,
  Heart,
  Palette,
  Pause,
  Play,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  CalendarRegion,
  CuratedReel,
  SavedCollection,
  ThemeId,
  TranslationId,
  UserPreferences,
} from '@/types/verbum';
import { getReelById } from '@/lib/reels';
import { TRANSLATION_LABELS } from '@/lib/canon';
import { CALENDAR_REGION_LABELS } from '@/lib/liturgy';

interface SavedTabProps {
  prefs: UserPreferences;
  likedIds: string[];
  collections: SavedCollection[];
  catalogSize?: number;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onCreateCollection: (name: string) => void;
  onDeleteCollection: (id: string) => void;
  onOpenReel: (reel: CuratedReel) => void;
}

const THEME_CARDS: {
  id: ThemeId;
  title: string;
  desc: string;
  previewBg: string;
  previewInk: string;
}[] = [
  {
    id: 'classical',
    title: 'Classical Art',
    desc: 'Luminous CC0 paintings & ambient videos',
    previewBg: 'linear-gradient(145deg, #3A2A1A 0%, #14100C 100%)',
    previewInk: '#FBF5E8',
  },
  {
    id: 'dark',
    title: 'Dark Contemplative',
    desc: 'Candlelit obsidian calm for night prayer',
    previewBg: 'linear-gradient(145deg, #161412 0%, #0A0908 100%)',
    previewInk: '#DFBE78',
  },
  {
    id: 'parchment',
    title: 'Warm Parchment',
    desc: 'Illuminated vellum & deep espresso ink',
    previewBg: 'linear-gradient(145deg, #F7F0E0 0%, #E8D9BC 100%)',
    previewInk: '#241B13',
  },
];

export function SavedTab({
  prefs,
  likedIds,
  collections,
  catalogSize,
  onUpdatePrefs,
  onCreateCollection,
  onDeleteCollection,
  onOpenReel,
}: SavedTabProps) {
  const [section, setSection] = useState<'collections' | 'likes' | 'settings'>(
    'collections',
  );
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(
    collections[0]?.id ?? null,
  );
  const [newColName, setNewColName] = useState('');

  const activeCollection =
    collections.find((c) => c.id === activeCollectionId) ?? collections[0];

  const renderReelList = (ids: string[], emptyText: string) => {
    void catalogSize;
    const items = ids
      .map((id) => getReelById(id))
      .filter((r): r is CuratedReel => Boolean(r));

    if (items.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-white/12 bg-[#161310] px-5 py-10 text-center">
          <p className="font-serif text-lg text-[#D8CEBC]">{emptyText}</p>
          <p className="mt-1 text-xs text-[#9C907E]">
            Saved items are stored privately on this device—even offline.
          </p>
        </div>
      );
    }

    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((reel) => (
          <button
            key={reel.id}
            type="button"
            onClick={() => onOpenReel(reel)}
            className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#171411] p-4 text-left transition hover:border-[#DFBE78]/40 hover:bg-[#1E1A15]"
          >
            <p className="line-clamp-3 font-serif text-base leading-relaxed text-[#FAF5EA]">
              “{reel.text[prefs.translation]}”
            </p>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/8 pt-2.5">
              <span className="text-[11px] font-semibold tracking-wider text-[#DFBE78] uppercase">
                {reel.citation[prefs.translation]}
              </span>
              <span className="text-[11px] text-[#9E9280] group-hover:text-[#DFBE78]">
                Open Reel →
              </span>
            </div>
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="verbum-scroll h-full w-full overflow-y-auto px-4 pt-5 pb-28 sm:px-6 md:pt-8">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#DFBE78] uppercase">
              Personal Devotional Library
            </p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-[#FAF5EA]">
              Saved & Preferences
            </h1>
          </div>

          <div
            role="tablist"
            aria-label="Saved library sections"
            className="inline-flex rounded-full border border-[#DFBE78]/20 bg-[#171411] p-1"
          >
            {(
              [
                { id: 'collections', label: 'Collections', icon: Bookmark },
                { id: 'likes', label: `Amen (${likedIds.length})`, icon: Heart },
                { id: 'settings', label: 'Settings', icon: Palette },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={section === id}
                onClick={() => setSection(id)}
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition ${
                  section === id
                    ? 'bg-[#DFBE78] text-[#17120B]'
                    : 'text-[#C2B7A5] hover:text-[#FAF5EA]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </header>

        {/* === COLLECTIONS === */}
        {section === 'collections' && (
          <div className="space-y-4">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              {collections.map((col) => {
                const selected = activeCollection?.id === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setActiveCollectionId(col.id)}
                    className={`inline-flex min-h-[36px] shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition ${
                      selected
                        ? 'border-[#DFBE78] bg-[#DFBE78]/18 text-[#F5DFA8]'
                        : 'border-white/12 bg-[#171411] text-[#C9BEA9] hover:border-white/25'
                    }`}
                  >
                    <span>{col.name}</span>
                    <span className="text-[10px] opacity-75">
                      {col.reelIds.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeCollection && (
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif text-xl font-semibold text-[#FAF5EA]">
                  {activeCollection.name}
                </h2>
                {collections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteCollection(activeCollection.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-[11px] text-[#C89494] hover:bg-white/5"
                  >
                    <Trash2 className="h-3 w-3" />
                    Delete Collection
                  </button>
                )}
              </div>
            )}

            {activeCollection &&
              renderReelList(
                activeCollection.reelIds,
                `No verses saved in “${activeCollection.name}” yet.`,
              )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newColName.trim()) return;
                onCreateCollection(newColName.trim());
                setNewColName('');
              }}
              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#171411] p-3"
            >
              <input
                id="saved-new-collection-name"
                name="collectionName"
                type="text"
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="Create a new collection (e.g., Gratitude, Mary, Peace)"
                aria-label="Create a new collection"
                maxLength={40}
                className="min-h-[38px] flex-1 bg-transparent px-2 text-xs text-[#FAF5EA] placeholder:text-[#8E8371] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newColName.trim()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#DFBE78] px-4 text-xs font-semibold text-[#17120B] disabled:opacity-40"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>
        )}

        {/* === LIKES / AMEN === */}
        {section === 'likes' &&
          renderReelList(
            likedIds,
            'Double-tap any Reel card or press Amen to gather favorite verses here.',
          )}

        {/* === SETTINGS === */}
        {section === 'settings' && (
          <div className="space-y-6">
            {/* Visual Theme Picker */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[#DFBE78]" />
                <h2 className="text-xs font-semibold tracking-[0.14em] text-[#D8CEBC] uppercase">
                  Reel Visual Theme
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {THEME_CARDS.map((t) => {
                  const selected = prefs.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ theme: t.id })}
                      aria-pressed={selected}
                      className={`flex flex-col overflow-hidden rounded-2xl border text-left transition ${
                        selected
                          ? 'border-[#DFBE78] ring-2 ring-[#DFBE78]/30'
                          : 'border-white/12 hover:border-white/25'
                      }`}
                    >
                      <div
                        className="flex h-20 items-center justify-center px-3"
                        style={{ background: t.previewBg, color: t.previewInk }}
                      >
                        <span className="font-serif text-lg italic">
                          “Be still…”
                        </span>
                      </div>
                      <div className="bg-[#171411] p-3">
                        <p className="text-xs font-semibold text-[#FAF5EA]">
                          {t.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#9E9280]">
                          {t.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Default 73-Book Translation */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#DFBE78]" />
                <h2 className="text-xs font-semibold tracking-[0.14em] text-[#D8CEBC] uppercase">
                  73-Book Catholic Bible Translation
                </h2>
              </div>
              <div className="grid gap-2.5">
                {(['webce', 'drb', 'cpdv'] as TranslationId[]).map((tid) => {
                  const info = TRANSLATION_LABELS[tid];
                  const selected = prefs.translation === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => onUpdatePrefs({ translation: tid })}
                      aria-pressed={selected}
                      className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                        selected
                          ? 'border-[#DFBE78] bg-[#DFBE78]/12'
                          : 'border-white/10 bg-[#171411] hover:border-white/25'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#FAF5EA]">
                          {info.name}
                        </p>
                        <p className="text-xs text-[#A89C89]">{info.tagline}</p>
                      </div>
                      <span className="rounded-full bg-white/8 px-2.5 py-0.5 text-[11px] font-semibold text-[#DFBE78]">
                        {info.short}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Liturgical Calendar Region */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#DFBE78]" />
                <h2 className="text-xs font-semibold tracking-[0.14em] text-[#D8CEBC] uppercase">
                  Liturgical Calendar (Today Tab)
                </h2>
              </div>
              <div className="grid gap-2.5">
                {(
                  ['philippines', 'general', 'usa'] as CalendarRegion[]
                ).map((reg) => {
                  const info = CALENDAR_REGION_LABELS[reg];
                  const selected = prefs.calendarRegion === reg;
                  return (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => onUpdatePrefs({ calendarRegion: reg })}
                      aria-pressed={selected}
                      className={`flex flex-col rounded-2xl border px-4 py-3 text-left transition ${
                        selected
                          ? 'border-[#DFBE78] bg-[#DFBE78]/12'
                          : 'border-white/10 bg-[#171411] hover:border-white/25'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#FAF5EA]">
                        {info.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#A89C89]">
                        {info.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Motion Control */}
            <section className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#171411] px-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-[#FAF5EA]">
                  Ambient Video & Artwork Motion
                </p>
                <p className="text-xs text-[#A89C89]">
                  Pause looping backdrops and Ken Burns drift across all cards.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdatePrefs({ motionPaused: !prefs.motionPaused })
                }
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#DFBE78]/35 bg-[#DFBE78]/14 px-3.5 text-xs font-semibold text-[#F4DFB0]"
              >
                {prefs.motionPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </>
                )}
              </button>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
