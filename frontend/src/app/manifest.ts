import type { MetadataRoute } from 'next';

// Static export: emitted once at build time as /manifest.webmanifest.
export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Africa Hub for Innovation & Development',
    short_name: 'AHFID',
    description: 'AHFID is a locally led development and management consulting firm in Abuja working on research, evaluation, data quality, institutional strengthening, capacity building and digital solutions.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#FFFFFF',
    theme_color: '#AA1F29',
    lang: 'en',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
