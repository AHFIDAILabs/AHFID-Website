import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PwaRegister } from '@/components/Pwa';
import { PartnerChip } from '@/components/PartnerChip';
import { Interactions } from '@/components/Interactions';
import { getCapabilities, getPage, getSettings, SITE_URL } from '@/lib/api';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Africa Hub for Innovation & Development (AHFID)', template: '%s | AHFID' },
  description:
    'AHFID is a locally led development and management consulting firm in Abuja working on research, evaluation, data quality, institutional strengthening, capacity building and digital solutions.',
  openGraph: { siteName: 'Africa Hub for Innovation & Development', type: 'website', locale: 'en_GB' },
  icons: {
    icon: [
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/favicon-48.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-180.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: { capable: true, title: 'AHFID', statusBarStyle: 'default' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#aa1f29' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [settings, caps, galleryPage] = await Promise.all([getSettings(), getCapabilities(), getPage('gallery')]);
  const hasGallery = Array.isArray(galleryPage?.content?.items) && galleryPage.content.items.length > 0;
  const capabilities = caps.map((c) => ({ title: c.title, slug: c.slug as string }));
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        {/* Marks the page as scripted before first paint, so reveal animations hide their content only when JS will show it. */}
        <Script id="js-flag" strategy="beforeInteractive">{"document.documentElement.classList.add('js')"}</Script>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-brand focus:px-4 focus:py-3 focus:text-white">
          Skip to main content
        </a>
        <Header logo={settings.logo} siteName={settings.siteName || 'AHFID'} capabilities={capabilities} cities={(settings.offices ?? []).map((o) => o.city)} hasGallery={hasGallery} social={settings.social} />
        <main id="main" className="flex-1" tabIndex={-1}>{children}</main>
        <Footer settings={settings} capabilities={capabilities} hasGallery={hasGallery} />
        <PartnerChip />
        <PwaRegister />
        <Interactions />
      </body>
    </html>
  );
}
