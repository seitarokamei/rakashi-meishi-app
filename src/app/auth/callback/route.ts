import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const go = (path: string) => NextResponse.redirect(new URL(path, origin), {
    headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' },
  });
  const code = searchParams.get('code');
  const hash = searchParams.get('token_hash');

  // A URL fragment is visible only to the browser. A redirect without a
  // fragment preserves it for this same-origin, client-side completion page.
  if (!code && !hash && !searchParams.has('error')) return go('/auth/complete');

  try {
    const client = await createSupabaseServerClient();
    if (code) {
      const { error } = await client.auth.exchangeCodeForSession(code);
      if (error) return go('/login?reason=expired');
    } else if (hash && searchParams.get('type') === 'email') {
      const { error } = await client.auth.verifyOtp({ token_hash: hash, type: 'email' });
      if (error) return go('/login?reason=expired');
    } else {
      return go('/login?reason=expired');
    }
    const { data: member, error } = await client.rpc('is_meishi_member');
    if (!error && member === true) return go('/');
    await client.auth.signOut({ scope: 'local' });
    return go(error ? '/login?reason=unavailable' : '/login?reason=denied');
  } catch {
    return go('/login?reason=unavailable');
  }
}
