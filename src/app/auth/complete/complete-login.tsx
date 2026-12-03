'use client';

import { useEffect, useRef } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase';

export function CompleteLogin() {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const fields = new URLSearchParams(window.location.hash.slice(1));
    window.history.replaceState(window.history.state, '', '/auth/complete');
    const access = fields.get('access_token');
    const refresh = fields.get('refresh_token');
    const type = fields.get('type');
    if (!access || !refresh || (type !== 'invite' && type !== 'magiclink') || fields.has('error')) {
      window.location.replace('/login?reason=expired');
      return;
    }

    async function finish(accessToken: string, refreshToken: string) {
      const client = createSupabaseBrowserClient();
      let destination = '/login?reason=unavailable';
      try {
        const { error } = await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        if (error) destination = '/login?reason=expired';
        else {
          const member = await client.rpc('is_meishi_member');
          if (!member.error && member.data === true) {
            window.location.replace('/');
            return;
          }
          if (!member.error) destination = '/login?reason=denied';
        }
      } catch {
        destination = '/login?reason=unavailable';
      }
      await client.auth.signOut({ scope: 'local' });
      window.location.replace(destination);
    }
    void finish(access, refresh).catch(() => window.location.replace('/login?reason=unavailable'));
  }, []);

  return <p role="status" className="py-12 text-center text-sm">ログインを確認しています…</p>;
}
