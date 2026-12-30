'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Link2, Share2, X } from 'lucide-react';
import type { CuratedReel, ThemeId, TranslationId } from '@/types/verbum';
import { getMediaAsset } from '@/lib/media';
import { TRANSLATION_LABELS } from '@/lib/canon';

interface ShareSheetProps {
  reel: CuratedReel | null;
  theme: ThemeId;
  translation: TranslationId;
  onClose: () => void;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function renderStoryCardPng(
  reel: CuratedReel,
  theme: ThemeId,
  translation: TranslationId,
): Promise<string> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const asset = getMediaAsset(reel.mediaId);
  const imgSrc = asset.kind === 'video' ? asset.poster ?? asset.src : asset.src;

  // Base background by theme
  if (theme === 'parchment') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#F7F0E0');
    bg.addColorStop(0.5, '#F2E7D1');
    bg.addColorStop(1, '#E6D6B7');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  } else if (theme === 'dark') {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#161310');
    bg.addColorStop(1, '#0A0807');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, asset.accentFrom);
    bg.addColorStop(1, asset.accentTo);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
  }

  // Draw sacred artwork layer
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new window.Image();
      i.crossOrigin = 'anonymous';
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = imgSrc;
    });

    const scale = Math.max(W / img.width, H / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = (W - dw) / 2;
    const dy = (H - dh) / 2;

    ctx.save();
    ctx.globalAlpha =
      theme === 'classical' ? 0.92 : theme === 'dark' ? 0.2 : 0.14;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  } catch {
    // Graceful gradient fallback if image not ready
  }

  // Scrim for editorial readability
  if (theme === 'classical') {
    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0, 'rgba(12, 9, 7, 0.72)');
    scrim.addColorStop(0.32, 'rgba(12, 9, 7, 0.42)');
    scrim.addColorStop(0.65, 'rgba(12, 9, 7, 0.56)');
    scrim.addColorStop(1, 'rgba(10, 8, 6, 0.9)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
  } else if (theme === 'dark') {
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.34, 40, W * 0.5, H * 0.34, 720);
    glow.addColorStop(0, 'rgba(223, 190, 120, 0.12)');
    glow.addColorStop(1, 'rgba(10, 8, 7, 0.58)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = 'rgba(247, 240, 224, 0.62)';
    ctx.fillRect(0, 0, W, H);
  }

  const ink = theme === 'parchment' ? '#241B13' : '#FCF8EF';
  const accent = theme === 'parchment' ? '#8B2E2E' : '#EBD093';
  const muted =
    theme === 'parchment'
      ? 'rgba(48, 36, 25, 0.74)'
      : 'rgba(248, 241, 228, 0.76)';

  // Hairline archival frame
  ctx.strokeStyle =
    theme === 'parchment'
      ? 'rgba(139, 46, 46, 0.24)'
      : 'rgba(235, 208, 147, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  // Subtle cross & Verbum masthead at top
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2, 134);
  ctx.lineTo(W / 2, 182);
  ctx.moveTo(W / 2 - 17, 152);
  ctx.lineTo(W / 2 + 17, 152);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '600 32px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('V E R B U M', W / 2, 232);

  // Verse text centered
  const text = `“${reel.text[translation] || reel.text.webce}”`;
  const fontSize =
    text.length < 110 ? 68 : text.length < 210 ? 56 : text.length < 320 ? 48 : 42;
  const lineHeight = Math.round(fontSize * 1.42);

  ctx.fillStyle = ink;
  ctx.font = `500 ${fontSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  const lines = wrapLines(ctx, text, W - 196);
  const blockHeight = lines.length * lineHeight;
  let y = Math.round(H * 0.48 - blockHeight / 2);

  for (const line of lines) {
    ctx.fillText(line, W / 2, y);
    y += lineHeight;
  }

  // Ornamental gold rule
  const ruleY = y + 36;
  ctx.fillStyle = accent;
  ctx.fillRect(W / 2 - 48, ruleY, 96, 3);

  // Citation + Translation
  ctx.fillStyle = accent;
  ctx.font = '600 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${reel.citation[translation].toUpperCase()}  ·  ${TRANSLATION_LABELS[translation].short}`,
    W / 2,
    ruleY + 66,
  );

  // Saint reflection footer
  ctx.fillStyle = muted;
  ctx.font = 'italic 30px Georgia, "Times New Roman", serif';
  const saintLines = wrapLines(ctx, `“${reel.saintQuote.quote}”`, W - 220).slice(0, 3);
  let sy = H - 270;
  for (const sl of saintLines) {
    ctx.fillText(sl, W / 2, sy);
    sy += 42;
  }
  ctx.fillStyle = accent;
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`— ${reel.saintQuote.author.toUpperCase()}`, W / 2, sy + 18);

  return canvas.toDataURL('image/png');
}

export function ShareSheet({
  reel,
  theme,
  translation,
  onClose,
}: ShareSheetProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [exportTheme, setExportTheme] = useState<ThemeId>(theme);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    setExportTheme(theme);
  }, [theme, reel?.id]);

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

  useEffect(() => {
    if (!reel) return;
    let cancelled = false;
    renderStoryCardPng(reel, exportTheme, translation).then((url) => {
      if (!cancelled) setPreviewUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [reel, exportTheme, translation]);

  const shareUrl =
    typeof window !== 'undefined' && reel
      ? `${window.location.origin}/v/${encodeURIComponent(reel.id)}`
      : '';

  const handleDownload = () => {
    if (!previewUrl || !reel) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = `verbum-${reel.id}.png`;
    a.click();
  };

  const handleNativeShare = async () => {
    if (!reel) return;
    const text = `“${reel.text[translation]}” — ${reel.citation[translation]} (${TRANSLATION_LABELS[translation].short})`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        if (previewUrl && navigator.canShare) {
          const blob = await (await fetch(previewUrl)).blob();
          const file = new File([blob], `verbum-${reel.id}.png`, {
            type: 'image/png',
          });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `${reel.citation[translation]} · Verbum`,
              text,
              url: shareUrl,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: `${reel.citation[translation]} · Verbum`,
          text,
          url: shareUrl,
        });
        return;
      } catch {
        // User canceled or native share unsupported
      }
    }
    handleDownload();
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="share-sheet-title"
      className="verbum-dialog fixed inset-x-0 bottom-0 top-auto z-50 mx-auto w-full max-w-md md:inset-y-6 md:my-auto"
    >
      {reel && (
        <div className="flex max-h-[90dvh] flex-col overflow-hidden rounded-t-[28px] border border-[#DFBE78]/20 bg-[#15120F] text-[#F7F1E4] shadow-2xl md:rounded-[28px]">
          <div className="flex items-center justify-between border-b border-[#DFBE78]/12 px-5 py-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-[#DFBE78] uppercase">
                9:16 Story Card & Link
              </p>
              <h2
                id="share-sheet-title"
                className="font-serif text-xl font-semibold text-[#FAF5EA]"
              >
                Share {reel.citation[translation]}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close share modal"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DFBE78]/20 bg-white/5 text-[#E5DAC6] hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="verbum-scroll flex flex-col items-center gap-4 overflow-y-auto px-5 py-5">
            {/* Theme Switcher for Card Export */}
            <div className="inline-flex rounded-full border border-white/12 bg-black/35 p-0.5">
              {(
                [
                  { id: 'classical', label: 'Classical Art' },
                  { id: 'dark', label: 'Contemplative' },
                  { id: 'parchment', label: 'Parchment' },
                ] as { id: ThemeId; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setExportTheme(t.id)}
                  className={`min-h-[30px] rounded-full px-3 text-[11px] font-semibold transition ${
                    exportTheme === t.id
                      ? 'bg-[#DFBE78] text-[#17120B]'
                      : 'text-[#BDB29E] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* 9:16 Card Live Preview */}
            <div className="relative aspect-[9/16] w-52 overflow-hidden rounded-2xl border border-[#DFBE78]/25 bg-[#0E0C0A] shadow-xl">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Shareable 9:16 Scripture card for ${reel.citation[translation]}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-[#9E9280]">
                  Rendering 9:16 card…
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="grid w-full grid-cols-2 gap-2.5">
              <button
                type="button"
                id="share-download-png"
                onClick={handleDownload}
                disabled={!previewUrl}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[#DFBE78] px-4 text-xs font-semibold text-[#17120B] transition hover:bg-[#ECD08D] disabled:opacity-40"
              >
                <Download className="h-4 w-4" />
                Save 9:16 PNG
              </button>

              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[#DFBE78]/35 bg-[#DFBE78]/14 px-4 text-xs font-semibold text-[#F4DFB0] transition hover:bg-[#DFBE78]/24"
              >
                <Share2 className="h-4 w-4" />
                Share Story
              </button>
            </div>

            <div className="grid w-full grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(shareUrl);
                  setCopiedLink(true);
                  window.setTimeout(() => setCopiedLink(false), 1800);
                }}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 text-xs font-medium text-[#E8DEC9] hover:bg-white/10"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#DFBE78]" />
                    Link Copied
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    Copy Deep Link
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(
                    `“${reel.text[translation]}” — ${reel.citation[translation]} (${TRANSLATION_LABELS[translation].short})`,
                  );
                  setCopiedText(true);
                  window.setTimeout(() => setCopiedText(false), 1800);
                }}
                className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 text-xs font-medium text-[#E8DEC9] hover:bg-white/10"
              >
                {copiedText ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#DFBE78]" />
                    Verse Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Verse Text
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
