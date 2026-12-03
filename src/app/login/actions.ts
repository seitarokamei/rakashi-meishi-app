'use server';

import { headers } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export async function sendLoginLink(input: string): Promise<string | null> {
  const allowed = new Set((process.env.MEISHI_MEMBER_EMAILS ?? '').split(',').map((email) => email.trim().toLowerCase()).filter(Boolean));
  if (allowed.size !== 2) return 'メールログインの設定を確認中です。管理者にお問い合わせください。';
  if (typeof input !== 'string' || !allowed.has(input.trim().toLowerCase())) return null;

  try {
    const origin = (await headers()).get('origin');
    if (!origin) return 'ページを再読み込みして、もう一度お試しください。';
    const client = await createSupabaseServerClient();
    const { error } = await client.auth.signInWithOtp({
      email: input.trim().toLowerCase(),
      options: { shouldCreateUser: true, emailRedirectTo: new URL('/auth/callback', origin).href },
    });
    if (error?.status === 429) return '短時間に複数回送信されています。少し待ってからお試しください。';
    if (error) return 'メールを送信できませんでした。時間をおいてお試しいただくか、管理者にご連絡ください。';
    return null;
  } catch {
    return '認証サービスに接続できません。通信状況をご確認ください。';
  }
}
