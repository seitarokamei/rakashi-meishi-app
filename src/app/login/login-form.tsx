'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Mail } from 'lucide-react';
import symbol from '@/assets/rakashi-symbol.png';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createSupabaseBrowserClient } from '@/lib/supabase';
import { sendLoginLink } from './actions';

export function LoginForm({ googleEnabled, initialError }: { googleEnabled: boolean; initialError: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<'link' | 'password'>('link');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(initialError);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (mode === 'link') {
        const message = await sendLoginLink(email);
        if (message) setError(message);
        else setSent(true);
      } else {
        const client = createSupabaseBrowserClient();
        const { error: authError } = await client.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) {
          setError('会社のメールアドレスとパスワードをご確認ください。');
          return;
        }
        const { data: member, error: accessError } = await client.rpc('is_meishi_member');
        if (accessError || member !== true) {
          await client.auth.signOut({ scope: 'local' });
          setError(accessError ? '利用権限を確認できませんでした。時間をおいてお試しください。' : 'このアカウントには利用権限がありません。');
          return;
        }
        router.replace('/');
        router.refresh();
      }
    } catch {
      setError('接続できませんでした。通信状況をご確認ください。');
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setError('');
    try {
      const { error } = await createSupabaseBrowserClient().auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: new URL('/auth/callback', window.location.origin).href, queryParams: { prompt: 'select_account' } },
      });
      if (!error) return;
    } catch {}
    setBusy(false);
    setError('Google に接続できませんでした。メールリンクでログインできます。');
  }

  return (
    <section className="mx-auto my-4 w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:my-10 sm:p-9">
      {sent
        ? <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-800"><Mail aria-hidden size={24} /></div>
        : <Image src={symbol} alt="" className="mb-5 h-auto w-14" loading="eager" unoptimized />}
      <h1 className="text-2xl font-bold tracking-tight text-slate-950">{sent ? 'メールをご確認ください' : '名刺管理にログイン'}</h1>
      {sent ? (
        <div className="mt-4 space-y-5">
          <p role="status" className="text-sm leading-7 text-slate-600">登録されたアドレス宛てにログインリンクを送信します。メールに届いたリンクを、今お使いのブラウザで開いてください。</p>
          <p className="break-all rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium">{email}</p>
          <Button variant="outline" className="w-full" onClick={() => { setSent(false); setError(''); }}>ログイン画面に戻る</Button>
        </div>
      ) : (
        <>
          <p className="mt-2 text-sm leading-6 text-slate-600">会社の Google Workspace メールアドレスをお使いください。</p>
          {googleEnabled && (
            <Button type="button" variant="outline" className="mt-6 min-h-11 w-full" onClick={google} disabled={busy}>Google アカウントで続ける</Button>
          )}
          <form className="mt-6 space-y-4" onSubmit={submit}>
            <div className="space-y-2">
              <Label htmlFor="email">会社のメールアドレス</Label>
              <Input id="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required value={email} className="min-h-11" onChange={(event) => setEmail(event.target.value)} />
            </div>
            {mode === 'password' && <div className="space-y-2">
              <Label htmlFor="password">パスワード</Label>
              <Input id="password" type="password" autoComplete="current-password" required value={password} className="min-h-11" onChange={(event) => setPassword(event.target.value)} />
            </div>}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <Button type="submit" disabled={busy} className="min-h-11 w-full rounded-lg bg-teal-800 text-white hover:bg-teal-900">
              {busy ? '処理中…' : mode === 'link' ? 'ログインリンクをメールで受け取る' : 'ログイン'}
            </Button>
          </form>
          <button type="button" disabled={busy} className="mt-4 min-h-10 w-full text-sm text-teal-800 underline underline-offset-4" onClick={() => {
            setMode(mode === 'link' ? 'password' : 'link'); setPassword(''); setError('');
          }}>
            {mode === 'link' ? '登録済みのパスワードでログイン' : 'パスワードを忘れた方はメールリンクでログイン'}
          </button>
        </>
      )}
      <details className="install-help mt-6 border-t border-slate-200 pt-4 text-sm text-slate-700">
        <summary className="py-2 font-medium">スマホのホーム画面に追加</summary>
        <p className="my-2 leading-6">iPhoneはSafariの共有メニューから「ホーム画面に追加」を選びます。AndroidはChromeのメニューから「アプリをインストール」または「ホーム画面に追加」を選びます。</p>
      </details>
    </section>
  );
}
