import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth';
import { AppShell } from '@/components/AppShell';
import { ConfirmProvider, DirtyProvider, ToastProvider } from '@/components/ui/ui';
import { OnlineProvider } from '@/lib/online';
import { OfflineBanner, PwaProvider } from '@/components/PwaManager';

export const metadata: Metadata = {
  title: 'AHFID website admin',
  description: 'Manage content for the Africa Hub for Innovation & Development website.',
  robots: { index: false, follow: false },
  manifest: '/manifest.webmanifest',
  applicationName: 'AHFID Admin',
  icons: {
    icon: [
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/favicon-48.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-180.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: { capable: true, title: 'AHFID Admin', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#AA1F29' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <OnlineProvider>
          <ToastProvider>
            <ConfirmProvider>
              <DirtyProvider>
                <PwaProvider>
                  <OfflineBanner />
                  <AuthProvider>
                    <AppShell>{children}</AppShell>
                  </AuthProvider>
                </PwaProvider>
              </DirtyProvider>
            </ConfirmProvider>
          </ToastProvider>
        </OnlineProvider>
      </body>
    </html>
  );
}
