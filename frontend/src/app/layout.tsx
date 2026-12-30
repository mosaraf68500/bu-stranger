import type { Metadata, Viewport } from 'next';
import { Hind_Siliguri, Plus_Jakarta_Sans } from 'next/font/google';
import { publicEnv } from '@/shared/config/env';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  variable: '--nf-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

const bangla = Hind_Siliguri({
  variable: '--nf-bangla',
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  metadataBase: new URL(publicEnv.siteUrl),
  title: {
    default: 'BU Stranger: talk to strangers in Bangla & English',
    template: '%s · BU Stranger',
  },
  description:
    'Anonymous text and voice chat with strangers, matched by language and topic. No sign-up. Plus your shareable Year Recap card.',
  applicationName: 'BU Stranger',
  openGraph: {
    type: 'website',
    siteName: 'BU Stranger',
    title: 'BU Stranger: অচেনা মানুষের সাথে কথা বলুন',
    description: 'Anonymous text & voice chat in Bangla and English. Make your Year Recap card.',
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#05050a',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${bangla.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
