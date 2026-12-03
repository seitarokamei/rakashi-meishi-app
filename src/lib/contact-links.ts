export function composeLinks(rawEmail: string | null, sender?: string) {
  const email = rawEmail?.trim();
  if (!email || !/^[^\s@,;<>:"\\]+@[^\s@,;<>:"\\]+\.[^\s@,;<>:"\\]+$/u.test(email)) return null;
  const gmail = new URL('https://mail.google.com/mail/');
  gmail.searchParams.set('view', 'cm');
  gmail.searchParams.set('fs', '1');
  gmail.searchParams.set('to', email);
  if (sender) gmail.searchParams.set('authuser', sender);
  return { gmail: gmail.toString(), mailto: 'mailto:' + encodeURIComponent(email).replace('%40', '@') };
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
