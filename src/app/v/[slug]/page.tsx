import type { Metadata } from 'next';
import { REELS_BY_ID } from '@/lib/reels';
import { VerbumApp } from '@/components/VerbumApp';

interface VersePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: VersePageProps): Promise<Metadata> {
  const { slug } = await params;
  const reel = REELS_BY_ID[decodeURIComponent(slug)];

  if (!reel) {
    return {
      title: 'Roman Catholic Scripture Reels',
      description:
        'Scroll uplifting 73-book Roman Catholic Bible verses with sacred art and Saint wisdom.',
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
  return <VerbumApp initialReelId={decodeURIComponent(slug)} />;
}
