import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  variable: '--font-serif',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  ),
  title: {
    default: 'Verbum — Roman Catholic Bible Reels',
    template: '%s · Verbum',
  },
  description:
    'Scroll through uplifting, inspirational Roman Catholic Bible verses across all 73 books with animated sacred art, Daily Mass Readings, Catechism cross-references, and Saint quotes.',
  applicationName: 'Verbum',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Verbum',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Verbum — Roman Catholic Bible Reels',
    description:
      'Uplifting 73-book Roman Catholic Scripture Reels with animated sacred art, Daily Mass Readings, and Saint wisdom.',
    type: 'website',
    siteName: 'Verbum',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#12100D',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="h-full overflow-hidden bg-[#0E0C0A] text-[#F8F3E8] font-sans selection:bg-[#D7B36A]/30 selection:text-[#FFF8EC]">
        {children}
      </body>
    </html>
  );
}
