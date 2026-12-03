import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { ContactRound } from 'lucide-react';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { SignOutButton } from '@/components/sign-out-button';

export const metadata: Metadata = {
  title: { default: 'RakAshi 名刺帳', template: '%s | RakAshi 名刺帳' },
  description: 'RakAshiの共有名刺帳。名刺を撮影して登録し、連絡先を検索できます。',
  appleWebApp: { capable: true, title: '名刺帳', statusBarStyle: 'default' },
  icons: { apple: '/apple-touch-icon.png', icon: '/app-icon-192.png' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#102d32', viewportFit: 'cover' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <html lang="ja"><body>
      <a href="#content" className="skip-link">本文へ</a>
      <header className="app-header"><div className="app-header-inner">
        <Link href="/" aria-label="RakAshi 名刺帳 ホーム" className="brand">
          <span className="brand-mark"><ContactRound size={22} strokeWidth={1.85} aria-hidden /></span>
          <span>RakAshi</span><span className="brand-divider" /><span className="brand-product">名刺帳</span>
        </Link>
        {user && <div className="account-tools"><span className="account-email">{user.email}</span><SignOutButton /></div>}
      </div></header>
      <main id="content" className="app-main">{children}</main>
      <Toaster richColors position="top-center" />
    </body></html>
  );
}
