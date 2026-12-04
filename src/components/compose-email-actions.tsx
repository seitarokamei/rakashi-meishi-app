'use client';

import { useState, useSyncExternalStore } from 'react';
import { Mail } from 'lucide-react';
import { composeLinks, getMailPlatform, type EmailRecipients } from '@/lib/contact-links';

const subscribe = () => () => {};
const browserPlatform = () => getMailPlatform(navigator.userAgent, navigator.maxTouchPoints);
const serverPlatform = () => 'unknown' as const;

function useComposeLink(recipients: EmailRecipients, sender?: string) {
  const platform = useSyncExternalStore(subscribe, browserPlatform, serverPlatform);
  const links = composeLinks(recipients, sender);
  if (!links) return null;
  return {
    platform, links,
    anchor: {
      href: platform === 'unknown' ? links.mailto : links[platform],
      target: platform === 'desktop' ? '_blank' : undefined,
      rel: 'noreferrer',
    },
  };
}

export function ComposeEmailAddress({ address, sender }: { address: string; sender?: string }) {
  const compose = useComposeLink(address, sender);
  return compose ? <a {...compose.anchor}>{address}</a> : <>{address}</>;
}

export function ComposeEmailActions({ recipients, sender, directory = false }: {
  recipients: EmailRecipients;
  sender?: string;
  directory?: boolean;
}) {
  const compose = useComposeLink(recipients, sender);
  const [manualCopy, setManualCopy] = useState('');
  const [copied, setCopied] = useState('');
  const label = directory ? '選択した人にメール作成' : 'Gmailで作成';
  if (!compose) return directory
    ? <button type="button" className="action-primary disabled:cursor-not-allowed disabled:opacity-50" disabled><Mail size={18} aria-hidden />{label}</button>
    : <p className="no-email">{recipients ? 'メールアドレスを編集するとGmailで作成できます。' : 'メールアドレスを登録するとGmailで作成できます。'}</p>;

  const { links, platform, anchor } = compose;
  const addresses = links.recipients.join(', ');
  async function copy() {
    try {
      await navigator.clipboard.writeText(addresses);
      setCopied(addresses);
      setManualCopy('');
    } catch {
      setManualCopy(addresses);
      setCopied('');
    }
  }

  return <div className="flex min-w-0 flex-wrap items-start gap-x-4 gap-y-2">
    <a className="action-primary" {...anchor}>
      <Mail size={18} aria-hidden />{label}
    </a>
    <details className="min-w-0 max-w-full text-sm">
      <summary className="cursor-pointer py-3 font-medium text-teal-800">ほかの方法</summary>
      <div className="flex flex-col items-start gap-3 py-2">
        {platform !== 'desktop' && <a className="subtle-link" href={links.desktop} target="_blank" rel="noreferrer">ブラウザ版Gmailで作成</a>}
        <a className="subtle-link" href={links.mailto}>端末のメールアプリで開く</a>
        <button className="subtle-link cursor-pointer" type="button" onClick={copy}>宛先をコピー</button>
        <span role="status" className="text-sm">{copied === addresses ? '宛先をコピーしました' : ''}</span>
        {manualCopy === addresses && <label className="w-full text-sm">
          宛先を選択してコピー
          <textarea readOnly value={addresses} onFocus={(event) => event.currentTarget.select()}
            className="mt-1 block w-full rounded-lg border p-2" />
        </label>}
      </div>
    </details>
    {sender && (platform === 'ios' || platform === 'android') && <p className="basis-full break-all text-xs text-slate-600">
      Gmailアプリでは差出人に {sender} を選んでください。
    </p>}
  </div>;
}
