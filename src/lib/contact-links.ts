export type EmailRecipients = string | readonly (string | null | undefined)[] | null;
type Platform = 'ios' | 'android' | 'desktop';

function validAddress(address: string) {
  const [local, domain, extra] = address.split('@');
  if (!local || !domain || extra !== undefined || address.length > 254) return false;
  if (!/^[\p{L}\p{M}\p{N}!.#$%&'*+/=?^_`{|}~-]+$/u.test(local) ||
      local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  const labels = domain.split('.');
  return labels.length > 1 && labels.every((label) => /^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?$/u.test(label));
}

export function getEmailRecipients(input: EmailRecipients): string[] {
  const recipients = new Map<string, string>();
  for (const entry of typeof input === 'string' ? [input] : input ?? []) {
    if (!entry || /[\r\n]/.test(entry)) continue;
    for (const part of entry.split(/[,;，；]/u)) {
      const address = part.trim();
      const key = address.toLowerCase();
      if (validAddress(address) && !recipients.has(key)) recipients.set(key, address);
    }
  }
  return Array.from(recipients.values());
}

export function getMailPlatform(userAgent: string, maxTouchPoints: number): Platform {
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1)) return 'ios';
  return /Android/i.test(userAgent) ? 'android' : 'desktop';
}

export function composeLinks(input: EmailRecipients, sender?: string) {
  const recipients = getEmailRecipients(input);
  if (!recipients.length) return null;
  const to = recipients.join(',');
  const encoded = recipients.map((address) => encodeURIComponent(address).replace('%40', '@')).join(',');
  const gmail = new URL('https://mail.google.com/mail/');
  gmail.searchParams.set('view', 'cm');
  gmail.searchParams.set('fs', '1');
  gmail.searchParams.set('to', to);
  let web = gmail.href;
  if (sender && validAddress(sender)) {
    // Carry the complete compose URL through Google's account-selection step.
    gmail.searchParams.set('authuser', sender);
    const chooser = new URL('https://accounts.google.com/AccountChooser');
    chooser.searchParams.set('Email', sender);
    chooser.searchParams.set('continue', gmail.href);
    web = chooser.href;
  }
  return {
    recipients,
    desktop: web,
    ios: 'googlegmail:///co?to=' + encodeURIComponent(to),
    // The opaque data part becomes mailto:person@example.com after Intent.parseUri.
    android: 'intent:' + encoded + '#Intent;scheme=mailto;action=android.intent.action.SENDTO;package=com.google.android.gm;S.browser_fallback_url=' + encodeURIComponent(web) + ';end',
    mailto: 'mailto:' + encoded,
  };
}

export function websiteLink(value: string | null) {
  if (!value) return undefined;
  try {
    const url = new URL(/^www\./i.test(value) ? 'https://' + value : value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
