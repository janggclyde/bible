'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Bookmark, Calendar, Flame } from 'lucide-react';
import type {
  CuratedReel,
  MoodId,
  NavTab,
  SavedCollection,
  ThemeId,
  TranslationId,
  UserPreferences,
} from '@/types/verbum';
import {
  boostMoodAffinity,
  DEFAULT_COLLECTIONS,
  DEFAULT_PREFS,
  loadCollections,
  loadLikedIds,
  loadMoodAffinity,
  loadPreferences,
  loadSeenIds,
  recordSeenId,
  saveCollections,
  saveLikedIds,
  savePreferences,
} from '@/lib/storage';
import {
  buildOrderedFeed,
  CURATED_REELS,
  getDailyFeaturedReel,
  loadExtendedOneLiners,
} from '@/lib/reels';
import { getMediaAsset } from '@/lib/media';
import { getLiturgicalDay, LITURGICAL_COLOR_STYLES } from '@/lib/liturgy';
import { TRANSLATION_LABELS } from '@/lib/canon';
import { ReelsFeed } from './ReelsFeed';
import { TodayTab } from './TodayTab';
import { BibleTab } from './BibleTab';
import { SavedTab } from './SavedTab';
import { ContextSheet } from './ContextSheet';
import { CollectionsSheet } from './CollectionsSheet';
import { ShareSheet } from './ShareSheet';

interface VerbumAppProps {
  initialReelId?: string;
  initialReel?: CuratedReel;
}

const TRANSLATION_ORDER: TranslationId[] = ['webce', 'drb', 'cpdv'];
const THEME_ORDER: ThemeId[] = ['classical', 'dark', 'parchment'];

export function VerbumApp({ initialReelId, initialReel }: VerbumAppProps) {
  const [activeTab, setActiveTab] = useState<NavTab>('reels');
  const [activeMood, setActiveMood] = useState<MoodId>('all');
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFS);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [collections, setCollections] =
    useState<SavedCollection[]>(DEFAULT_COLLECTIONS);
  const [cleanView, setCleanView] = useState(false);

  // Full 10,044-Reel catalog (110 flagship immediately for instant SSR, then +9,934 one-liners)
  const [extendedReels, setExtendedReels] = useState<CuratedReel[]>([]);
  const [shuffleNonce, setShuffleNonce] = useState(0);

  // Feed ordering state (hydrated on client so fresh daily mix respects local seen history)
  const [sessionSeed] = useState(() => {
    const now = new Date();
    return now.getFullYear() * 1000 + now.getMonth() * 40 + now.getDate();
  });
  const [seenSnapshot, setSeenSnapshot] = useState<string[]>([]);
  const [moodAffinitySnapshot, setMoodAffinitySnapshot] = useState<
    Record<string, number>
  >({});
  const [customTopReel, setCustomTopReel] = useState<CuratedReel | null>(
    initialReel ?? null,
  );
  const [priorityReelId, setPriorityReelId] = useState<string | undefined>(
    initialReelId,
  );
  const [activeBackdropMediaId, setActiveBackdropMediaId] = useState<string>(
    initialReel?.mediaId ?? 'art-nativity',
  );

  // Bible deep-jump state
  const [bibleJump, setBibleJump] = useState<{
    bookId: string | null;
    chapter: number | null;
  }>({ bookId: null, chapter: null });

  // Active modals
  const [contextModal, setContextModal] = useState<{
    reel: CuratedReel;
    tab: 'wisdom' | 'chapter';
  } | null>(null);
  const [saveModalReel, setSaveModalReel] = useState<CuratedReel | null>(null);
  const [shareModalReel, setShareModalReel] = useState<CuratedReel | null>(null);

  // Hydrate local preferences, load full 10,000 one-liners catalog & register PWA SW
  useEffect(() => {
    let cancelled = false;
    setPrefs(loadPreferences());
    setLikedIds(loadLikedIds());
    setCollections(loadCollections());
    setSeenSnapshot(loadSeenIds());
    setMoodAffinitySnapshot(loadMoodAffinity());

    loadExtendedOneLiners()
      .then((extra) => {
        if (!cancelled) {
          setExtendedReels(extra);
        }
      })
      .catch(() => {
        // Gracefully remain on flagship curated Reels if offline & uncached
      });

    if ('serviceWorker' in navigator) {
      const isLocalHost =
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1';
      if (isLocalHost) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => regs.forEach((reg) => reg.unregister()))
          .catch(() => {});
      } else if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('/sw.js').catch(() => {
          // Non-blocking PWA registration
        });
      }
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const updatePrefs = useCallback((patch: Partial<UserPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  const cycleTranslation = useCallback(() => {
    setPrefs((prev) => {
      const nextIdx =
        (TRANSLATION_ORDER.indexOf(prev.translation) + 1) %
        TRANSLATION_ORDER.length;
      const next = { ...prev, translation: TRANSLATION_ORDER[nextIdx] };
      savePreferences(next);
      return next;
    });
  }, []);

  const cycleTheme = useCallback(() => {
    setPrefs((prev) => {
      const nextIdx =
        (THEME_ORDER.indexOf(prev.theme) + 1) % THEME_ORDER.length;
      const next = { ...prev, theme: THEME_ORDER[nextIdx] };
      savePreferences(next);
      return next;
    });
  }, []);

  const likedSet = useMemo(() => new Set(likedIds), [likedIds]);
  const savedSet = useMemo(() => {
    const s = new Set<string>();
    for (const c of collections) {
      for (const id of c.reelIds) s.add(id);
    }
    return s;
  }, [collections]);

  const dailyFeatured = useMemo(() => getDailyFeaturedReel(), []);

  const allReels = useMemo(
    () =>
      extendedReels.length > 0
        ? [...CURATED_REELS, ...extendedReels]
        : CURATED_REELS,
    [extendedReels],
  );

  const orderedReels = useMemo(() => {
    const base = buildOrderedFeed({
      mood: activeMood,
      seenIds: seenSnapshot,
      moodAffinity: moodAffinitySnapshot,
      priorityReelId,
      sessionSeed,
      shuffleNonce,
      allReels,
    });
    if (customTopReel) {
      return [customTopReel, ...base.filter((r) => r.id !== customTopReel.id)];
    }
    return base;
  }, [
    activeMood,
    seenSnapshot,
    moodAffinitySnapshot,
    priorityReelId,
    sessionSeed,
    shuffleNonce,
    allReels,
    customTopReel,
  ]);

  const handleToggleLike = useCallback((reel: CuratedReel) => {
    setLikedIds((prev) => {
      const exists = prev.includes(reel.id);
      const next = exists
        ? prev.filter((id) => id !== reel.id)
        : [reel.id, ...prev];
      saveLikedIds(next);
      if (!exists) {
        boostMoodAffinity(reel.mood, 1);
      }
      return next;
    });
  }, []);

  const handleToggleReelInCollection = useCallback(
    (collectionId: string, reelId: string) => {
      setCollections((prev) => {
        const next = prev.map((col) => {
          if (col.id !== collectionId) return col;
          const has = col.reelIds.includes(reelId);
          return {
            ...col,
            reelIds: has
              ? col.reelIds.filter((id) => id !== reelId)
              : [reelId, ...col.reelIds],
          };
        });
        saveCollections(next);
        return next;
      });
    },
    [],
  );

  const handleCreateCollection = useCallback(
    (name: string, initialReelId?: string) => {
      const id = `col-${Date.now().toString(36)}`;
      setCollections((prev) => {
        const next: SavedCollection[] = [
          ...prev,
          {
            id,
            name,
            reelIds: initialReelId ? [initialReelId] : [],
            createdAt: new Date().toISOString(),
          },
        ];
        saveCollections(next);
        return next;
      });
    },
    [],
  );

  const handleDeleteCollection = useCallback((id: string) => {
    setCollections((prev) => {
      const next = prev.filter((c) => c.id !== id);
      saveCollections(next);
      return next;
    });
  }, []);

  const handleActiveReelChange = useCallback((reel: CuratedReel) => {
    setActiveBackdropMediaId(reel.mediaId);
    recordSeenId(reel.id);
  }, []);

  const handleOpenInBibleReader = useCallback(
    (bookId: string, chapter: number) => {
      setBibleJump({ bookId, chapter });
      setActiveTab('bible');
      setCleanView(false);
    },
    [],
  );

  const handleOpenReelFromElsewhere = useCallback((reel: CuratedReel) => {
    setActiveMood('all');
    setCustomTopReel(reel);
    setPriorityReelId(reel.id);
    setActiveTab('reels');
    setCleanView(false);
  }, []);

  const backdropAsset = getMediaAsset(activeBackdropMediaId);
  const todayLit = useMemo(
    () => getLiturgicalDay(new Date(), prefs.calendarRegion),
    [prefs.calendarRegion],
  );
  const litColor = LITURGICAL_COLOR_STYLES[todayLit.color];

  const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Flame }[] = [
    { id: 'reels', label: 'Reels', icon: Flame },
    { id: 'today', label: 'Today', icon: Calendar },
    { id: 'bible', label: 'Bible', icon: BookOpen },
    { id: 'saved', label: 'Saved', icon: Bookmark },
  ];

  return (
    <div className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0E0C0A] text-[#F8F3E8] md:flex-row">
      {/* Ambient Desktop Blurred Sacred Backdrop */}
      {activeTab === 'reels' && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 hidden overflow-hidden md:block"
        >
          <img
            src={
              backdropAsset.kind === 'video'
                ? backdropAsset.poster ?? backdropAsset.src
                : backdropAsset.src
            }
            alt=""
            className="h-full w-full scale-110 object-cover opacity-22 blur-3xl transition-all duration-700"
          />
          <div className="absolute inset-0 bg-[#0D0B09]/76" />
        </div>
      )}

      {/* Desktop Left Navigation Rail (Instagram Web style) */}
      <aside
        aria-label="Primary navigation"
        className={`relative z-30 hidden w-60 shrink-0 flex-col justify-between border-r border-[#DFBE78]/14 bg-[#12100D]/92 px-4 py-6 backdrop-blur-xl transition-opacity duration-200 md:flex ${
          cleanView ? 'opacity-20 hover:opacity-100' : 'opacity-100'
        }`}
      >
        <div>
          <div className="flex items-center gap-2.5 px-3 pb-6">
            <img
              src="/icons/icon-192.png"
              alt="Verbum emblem"
              className="h-9 w-9 rounded-xl border border-[#DFBE78]/30"
            />
            <div>
              <p className="font-serif text-xl font-semibold tracking-wide text-[#FAF5EA]">
                Verbum
              </p>
              <p className="text-[10px] tracking-[0.14em] text-[#B8AC98] uppercase">
                Catholic Scripture
              </p>
            </div>
          </div>

          <nav className="flex flex-col gap-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  id={`nav-desktop-${id}`}
                  onClick={() => {
                    setActiveTab(id);
                    setCleanView(false);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center gap-3 rounded-2xl px-3.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78] ${
                    active
                      ? 'bg-[#DFBE78]/16 text-[#F5DFA8]'
                      : 'text-[#C2B7A5] hover:bg-white/5 hover:text-[#FAF5EA]'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${
                      active ? 'text-[#DFBE78]' : 'text-[#9A8E7D]'
                    }`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Liturgical Season & Active Translation Footer Card */}
        <div className="space-y-2.5 rounded-2xl border border-[#DFBE78]/15 bg-[#181410] p-3.5">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: litColor.hex }}
            />
            <span className="truncate text-[10px] font-semibold tracking-[0.12em] text-[#E4CFA0] uppercase">
              {todayLit.season}
            </span>
          </div>
          <p className="line-clamp-2 font-serif text-sm font-medium leading-snug text-[#F4ECE0]">
            {todayLit.title}
          </p>
          <button
            type="button"
            onClick={cycleTranslation}
            className="w-full rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5 text-left text-[11px] font-semibold text-[#C8BDA9] transition hover:border-[#DFBE78]/35 hover:text-[#F4DFB0]"
          >
            Bible: {TRANSLATION_LABELS[prefs.translation].short} · 73 Books
          </button>
        </div>
      </aside>

      {/* Main Content Stage */}
      <main className="relative z-10 min-h-0 flex-1 overflow-hidden">
        {activeTab === 'reels' && (
          <ReelsFeed
            reels={orderedReels}
            activeMood={activeMood}
            onSelectMood={(m) => {
              setActiveMood(m);
              setCustomTopReel(null);
              setPriorityReelId(undefined);
            }}
            dailyFeaturedId={dailyFeatured.id}
            shuffleNonce={shuffleNonce}
            onShuffle={() => {
              setCustomTopReel(null);
              setPriorityReelId(undefined);
              setShuffleNonce((n) => n + 1);
            }}
            theme={prefs.theme}
            translation={prefs.translation}
            likedSet={likedSet}
            savedSet={savedSet}
            motionPaused={prefs.motionPaused}
            cleanView={cleanView}
            onCleanViewChange={setCleanView}
            onActiveReelChange={handleActiveReelChange}
            onToggleLike={handleToggleLike}
            onOpenSave={(r) => setSaveModalReel(r)}
            onOpenContext={(r, tab) => setContextModal({ reel: r, tab })}
            onOpenShare={(r) => setShareModalReel(r)}
            onCycleTranslation={cycleTranslation}
            onCycleTheme={cycleTheme}
            onToggleMotionPaused={() =>
              updatePrefs({ motionPaused: !prefs.motionPaused })
            }
          />
        )}

        {activeTab === 'today' && (
          <TodayTab
            calendarRegion={prefs.calendarRegion}
            translation={prefs.translation}
            theme={prefs.theme}
            likedSet={likedSet}
            savedSet={savedSet}
            motionPaused={prefs.motionPaused}
            cleanView={cleanView}
            onCleanViewChange={setCleanView}
            onToggleLike={handleToggleLike}
            onOpenSave={(r) => setSaveModalReel(r)}
            onOpenContext={(r, tab) => setContextModal({ reel: r, tab })}
            onOpenShare={(r) => setShareModalReel(r)}
            onCycleTranslation={cycleTranslation}
            onCycleTheme={cycleTheme}
            onToggleMotionPaused={() =>
              updatePrefs({ motionPaused: !prefs.motionPaused })
            }
            onOpenInBibleReader={handleOpenInBibleReader}
          />
        )}

        {activeTab === 'bible' && (
          <BibleTab
            translation={prefs.translation}
            initialBookId={bibleJump.bookId}
            initialChapter={bibleJump.chapter}
            onChangeTranslation={(t) => updatePrefs({ translation: t })}
            onOpenVerseAsReel={handleOpenReelFromElsewhere}
          />
        )}

        {activeTab === 'saved' && (
          <SavedTab
            prefs={prefs}
            likedIds={likedIds}
            collections={collections}
            catalogSize={allReels.length}
            onUpdatePrefs={updatePrefs}
            onCreateCollection={(name) => handleCreateCollection(name)}
            onDeleteCollection={handleDeleteCollection}
            onOpenReel={handleOpenReelFromElsewhere}
          />
        )}
      </main>

      {/* Mobile 4-Tab Instagram-Style Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className={`relative z-30 flex shrink-0 items-center justify-around border-t border-[#DFBE78]/14 bg-[#110E0B]/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl transition-opacity duration-200 md:hidden ${
          cleanView ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              id={`nav-mobile-${id}`}
              onClick={() => {
                setActiveTab(id);
                setCleanView(false);
              }}
              aria-current={active ? 'page' : undefined}
              className="flex min-h-[46px] min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFBE78]"
            >
              <Icon
                className={`h-5 w-5 transition ${
                  active ? 'text-[#DFBE78]' : 'text-[#9A8E7D]'
                }`}
              />
              <span
                className={`text-[10px] font-semibold tracking-wider uppercase ${
                  active ? 'text-[#F5DFA8]' : 'text-[#9A8E7D]'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Native Top-Layer Modal Sheets */}
      <ContextSheet
        reel={contextModal?.reel ?? null}
        initialTab={contextModal?.tab ?? 'wisdom'}
        translation={prefs.translation}
        onChangeTranslation={(t) => updatePrefs({ translation: t })}
        onClose={() => setContextModal(null)}
        onOpenInBibleReader={handleOpenInBibleReader}
      />

      <CollectionsSheet
        reel={saveModalReel}
        translation={prefs.translation}
        collections={collections}
        onToggleReelInCollection={handleToggleReelInCollection}
        onCreateCollection={handleCreateCollection}
        onClose={() => setSaveModalReel(null)}
      />

      <ShareSheet
        reel={shareModalReel}
        theme={prefs.theme}
        translation={prefs.translation}
        onClose={() => setShareModalReel(null)}
      />
    </div>
  );
}
