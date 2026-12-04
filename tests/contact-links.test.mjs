import assert from 'node:assert/strict';
import test from 'node:test';
import { composeLinks, getEmailRecipients, getMailPlatform } from '../src/lib/contact-links.ts';

const first = 'sales+apac@example.com';
const second = "o'connor&desk#1@example.org";
const sender = 'team+work@example.net';

test('iPhone and both iPad user agents select the native Gmail compose scheme', () => {
  assert.equal(getMailPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), 'ios');
  assert.equal(getMailPlatform('Mozilla/5.0 (iPad; CPU OS 17_6 like Mac OS X)', 5), 'ios');
  assert.equal(getMailPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15', 5), 'ios');
  assert.equal(getMailPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', 0), 'desktop');
  assert.equal(getMailPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 5), 'android');
  assert.equal(getMailPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10), 'desktop');
});

test('addresses are parsed, deduplicated and preserved across all compose paths', () => {
  const links = composeLinks([first, null, first.toUpperCase() + '; ' + second, 'bad'], sender);
  assert.deepEqual(links.recipients, [first, second]);
  const expected = links.recipients.join(',');
  const ios = new URL(links.ios);
  assert.equal(ios.protocol, 'googlegmail:');
  assert.equal(ios.pathname, '/co');
  assert.equal(ios.searchParams.get('to'), expected);
  assert.equal(decodeURIComponent(links.mailto.slice('mailto:'.length)), expected);
  const [intentData, intentMetadata] = links.android.split('#Intent;');
  assert.equal(decodeURIComponent(intentData.slice('intent:'.length)), expected);
  assert.ok(intentMetadata.includes('scheme=mailto;action=android.intent.action.SENDTO;package=com.google.android.gm;'));
  const fallback = intentMetadata.match(/;S\.browser_fallback_url=([^;]+);end$/)[1];
  assert.equal(decodeURIComponent(fallback), links.desktop);
  const chooser = new URL(links.desktop);
  assert.equal(chooser.origin, 'https://accounts.google.com');
  assert.equal(chooser.searchParams.get('Email'), sender);
  const web = new URL(chooser.searchParams.get('continue'));
  assert.equal(web.origin, 'https://mail.google.com');
  assert.equal(web.searchParams.get('authuser'), sender);
  assert.equal(web.searchParams.get('view'), 'cm');
  assert.equal(web.searchParams.get('to'), expected);
});

test('punctuation remains part of the address and cannot introduce extra headers', () => {
  const address = 'dept%alpha?bcc=tag@example.org';
  const links = composeLinks(address);
  const web = new URL(links.desktop);
  assert.equal(web.searchParams.get('to'), address);
  assert.equal(web.searchParams.has('bcc'), false);
  assert.equal(new URL(links.mailto).search, '');
  assert.equal(new URL(links.ios).searchParams.get('to'), address);
  assert.deepEqual(getEmailRecipients(['invalid', 'a@example.org\r\nbcc:more@example.org', '', null]), []);
  assert.equal(composeLinks([]), null);
});
