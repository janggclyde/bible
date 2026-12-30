import { ImageResponse } from 'next/og';
import { CURATED_REELS } from '@/lib/reels';
import { getServerReelById } from '@/lib/reels-server';

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

interface OgProps {
  params: Promise<{ slug: string }>;
}

export default async function OpenGraphImage({ params }: OgProps) {
  const { slug } = await params;
  const reel = getServerReelById(decodeURIComponent(slug)) ?? CURATED_REELS[0];
  const text = reel.text.webce;
  const displayQuote = text.length > 220 ? `${text.slice(0, 217)}…` : text;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 76px',
          background:
            'linear-gradient(145deg, #271E15 0%, #14100C 55%, #0B0907 100%)',
          color: '#FAF5EA',
          fontFamily: 'Georgia, serif',
          border: '2px solid rgba(223, 190, 120, 0.35)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span
            style={{
              fontSize: 28,
              letterSpacing: '0.22em',
              color: '#EBD093',
              fontWeight: 600,
            }}
          >
            VERBUM
          </span>
          <span
            style={{
              fontSize: 18,
              letterSpacing: '0.14em',
              color: 'rgba(248, 243, 232, 0.65)',
              textTransform: 'uppercase',
            }}
          >
            73-Book Roman Catholic Bible
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
            marginTop: 12,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: displayQuote.length > 150 ? 38 : 46,
              lineHeight: 1.35,
              color: '#FCF8EF',
            }}
          >
            {`“${displayQuote}”`}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              fontSize: 24,
              color: '#EBD093',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
            }}
          >
            <span>{reel.citation.webce}</span>
            <span style={{ opacity: 0.55 }}>·</span>
            <span style={{ fontSize: 20, opacity: 0.85 }}>WEB-CE</span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 20,
            color: 'rgba(248, 243, 232, 0.72)',
            fontStyle: 'italic',
          }}
        >
          <span>{`“${reel.saintQuote.quote}”`}</span>
          <span
            style={{
              fontStyle: 'normal',
              color: '#DFBE78',
              fontSize: 18,
              marginLeft: 24,
              flexShrink: 0,
            }}
          >
            {`— ${reel.saintQuote.author}`}
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
