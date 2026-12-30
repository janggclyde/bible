import type { Metadata } from 'next';
import { getServerReelById } from '@/lib/reels-server';
import { VerbumApp } from '@/components/VerbumApp';

interface VersePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: VersePageProps): Promise<Metadata> {
  const { slug } = await params;
  const reel = getServerReelById(decodeURIComponent(slug));

  if (!reel) {
    return {
      title: 'Roman Catholic Scripture Reels',
      description:
        'Scroll 10,000 uplifting 73-book Roman Catholic Bible one-liners with sacred art, live-action Holy Land videos, and Saint wisdom.',
    };
  }

  const title = `${reel.citation.webce} — Roman Catholic Scripture`;
  const description = `“${reel.text.webce}” — ${reel.citation.webce} (WEB-CE). ${reel.saintQuote.author}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function VerseDeepLinkPage({ params }: VersePageProps) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const initialReel = getServerReelById(decoded);
  return <VerbumApp initialReelId={decoded} initialReel={initialReel} />;
}
