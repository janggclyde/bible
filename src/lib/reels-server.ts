import fs from 'node:fs';
import path from 'node:path';
import type { CuratedReel } from '@/types/verbum';
import {
  hydrateOneLinersPayload,
  REELS_BY_ID,
  type CompactOneLinersPayload,
} from '@/lib/reels';

let serverExtendedById: Map<string, CuratedReel> | null = null;

function ensureServerCatalog(): Map<string, CuratedReel> {
  if (serverExtendedById) return serverExtendedById;

  const map = new Map<string, CuratedReel>(Object.entries(REELS_BY_ID));
  try {
    const filePath = path.join(
      process.cwd(),
      'public/data/one-liners-10000.json',
    );
    const raw = fs.readFileSync(filePath, 'utf8');
    const payload = JSON.parse(raw) as CompactOneLinersPayload;
    const hydrated = hydrateOneLinersPayload(payload);
    for (const reel of hydrated) {
      map.set(reel.id, reel);
    }
  } catch {
    // Fallback gracefully to flagship curated Reels if file unavailable
  }

  serverExtendedById = map;
  return map;
}

/** Server-side lookup across all 10,044 Reels (10,000 one-liners + 44 classics). */
export function getServerReelById(id: string): CuratedReel | undefined {
  return REELS_BY_ID[id] ?? ensureServerCatalog().get(id);
}
