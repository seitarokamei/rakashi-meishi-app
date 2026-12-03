'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';
import { toast } from 'sonner';

export function SignOutButton() {
  const [pending, setPending] = useState(false);
  async function signOut() {
    setPending(true);
    try {
      const client = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      window.location.replace('/login');
    } catch {
      setPending(false);
      toast.error('ログアウトできませんでした。もう一度お試しください。');
    }
  }
  return <button className="signout" type="button" disabled={pending} onClick={signOut} aria-label="ログアウト"><LogOut size={17} aria-hidden /><span>ログアウト</span></button>;
}
