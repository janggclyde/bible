'use client';

import { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, FolderPlus, X } from 'lucide-react';
import type { CuratedReel, SavedCollection, TranslationId } from '@/types/verbum';

interface CollectionsSheetProps {
  reel: CuratedReel | null;
  translation: TranslationId;
  collections: SavedCollection[];
  onToggleReelInCollection: (collectionId: string, reelId: string) => void;
  onCreateCollection: (name: string, initialReelId?: string) => void;
  onClose: () => void;
}

export function CollectionsSheet({
  reel,
  translation,
  collections,
  onToggleReelInCollection,
  onCreateCollection,
  onClose,
}: CollectionsSheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (reel) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [reel]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onDialogClose = () => onClose();
    dialog.addEventListener('close', onDialogClose);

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

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || !reel) return;
    onCreateCollection(trimmed, reel.id);
    setNewName('');
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="collections-sheet-title"
      className="verbum-dialog fixed inset-x-0 bottom-0 top-auto z-50 mx-auto w-full max-w-md md:inset-y-auto md:my-auto"
    >
      {reel && (
        <div className="overflow-hidden rounded-t-[28px] border border-[#DFBE78]/20 bg-[#15120F] text-[#F7F1E4] shadow-2xl md:rounded-[28px]">
          <div className="flex items-center justify-between border-b border-[#DFBE78]/12 px-5 py-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DFBE78] uppercase">
                {reel.citation[translation]}
              </p>
              <h2
                id="collections-sheet-title"
                className="font-serif text-xl font-semibold text-[#FAF5EA]"
              >
                Save to Collection
              </h2>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close collections picker"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DFBE78]/20 bg-white/5 text-[#E5DAC6] hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="verbum-scroll max-h-[55dvh] space-y-2 overflow-y-auto px-5 py-4">
            {collections.map((col) => {
              const checked = col.reelIds.includes(reel.id);
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onToggleReelInCollection(col.id, reel.id)}
                  className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                    checked
                      ? 'border-[#DFBE78]/50 bg-[#DFBE78]/14 text-[#FFF8EA]'
                      : 'border-white/10 bg-[#1C1814] text-[#E3DAC8] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Bookmark
                      className={`h-4 w-4 ${
                        checked ? 'fill-[#DFBE78] text-[#DFBE78]' : 'text-[#A69A86]'
                      }`}
                    />
                    <div>
                      <p className="text-sm font-semibold">{col.name}</p>
                      <p className="text-[11px] text-[#A99D89]">
                        {col.reelIds.length}{' '}
                        {col.reelIds.length === 1 ? 'passage' : 'passages'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                      checked
                        ? 'border-[#DFBE78] bg-[#DFBE78] text-[#17120B]'
                        : 'border-white/20'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleCreate}
            className="flex items-center gap-2 border-t border-[#DFBE78]/12 px-5 py-4"
          >
            <input
              id="sheet-new-collection-name"
              name="collectionName"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New collection (e.g., For Hard Days)"
              maxLength={40}
              aria-label="New collection name"
              className="min-h-[40px] flex-1 rounded-full border border-white/15 bg-black/35 px-4 text-xs text-[#FAF5EA] placeholder:text-[#8E8371] focus:border-[#DFBE78] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newName.trim()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#DFBE78] px-4 text-xs font-semibold text-[#17120B] transition hover:bg-[#ECD08D] disabled:opacity-40"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Create
            </button>
          </form>
        </div>
      )}
    </dialog>
  );
}
