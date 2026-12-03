import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import type { OcrResult } from '@/lib/types';

const VISION_API_URL = 'https://vision.googleapis.com/v1/images:annotate';
const MAX_IMAGE = 3 * 1024 * 1024;
const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const json = (data: unknown, status = 200) => NextResponse.json(data, {
  status,
  headers: { 'Cache-Control': 'no-store' },
});

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: member, error } = await supabase.rpc('is_meishi_member');
    if (error || member !== true) return json({ error: '利用を許可されたアカウントでログインしてください。' }, 403);

    const type = request.headers.get('content-type')?.split(';')[0];
    const legacy = type === 'application/json';
    if (!legacy && (!type || !allowedTypes.has(type))) {
      return json({ error: 'JPEG・PNG・WebPの画像を選んでください。' }, 415);
    }
    const limit = legacy ? 4 * Math.ceil(MAX_IMAGE / 3) + 1024 : MAX_IMAGE;
    if (Number(request.headers.get('content-length')) > limit) return json({ error: '画像が大きすぎます。' }, 413);

    const bytes = Buffer.from(await request.arrayBuffer());
    if (!bytes.length || bytes.length > limit) return json({ error: '画像サイズを確認してください。' }, bytes.length ? 413 : 400);
    let imageBase64: string;
    if (legacy) {
      const payload = JSON.parse(bytes.toString('utf8'));
      if (!allowedTypes.has(payload?.mediaType) || typeof payload.imageBase64 !== 'string' ||
          !payload.imageBase64 || payload.imageBase64.length > 4 * Math.ceil(MAX_IMAGE / 3) ||
          !/^[A-Za-z0-9+/]+={0,2}$/.test(payload.imageBase64)) {
        return json({ error: '画像データを確認してください。' }, 400);
      }
      imageBase64 = payload.imageBase64;
    } else {
      imageBase64 = bytes.toString('base64');
    }

    const key = process.env.GOOGLE_CLOUD_API_KEY;
    if (!key || key === 'your_google_cloud_api_key_here') {
      return json({ error: '画像読み取りの設定が完了していません。' }, 503);
    }
    const response = await fetch(VISION_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ requests: [{
        image: { content: imageBase64 },
        features: [{ type: 'DOCUMENT_TEXT_DETECTION' }],
      }] }),
    });
    if (!response.ok) return json({ error: '読み取りサービスに接続できませんでした。' }, 502);
    const payload = (await response.json()).responses?.[0];
    if (payload?.error) return json({ error: '画像を読み取れませんでした。' }, 422);
    const fullText = payload?.fullTextAnnotation?.text;
    if (typeof fullText !== 'string' || !fullText.trim()) {
      return json({ error: '文字を検出できませんでした。ピントを合わせて撮り直してください。' }, 422);
    }
    const result = parseBusinessCardText(fullText);
    if (!Object.keys(result).length) return json({ error: '名刺の項目を特定できませんでした。' }, 422);
    return json(result);
  } catch (error) {
    if (error instanceof SyntaxError) return json({ error: '画像データを確認してください。' }, 400);
    return json({ error: '読み取りサービスが応答しませんでした。時間をおいて再試行してください。' }, 503);
  }
}

function parseBusinessCardText(fullText: string): OcrResult {
  const lines = fullText.normalize('NFKC').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const text = lines.join('\n');
  const result: OcrResult = {};
  const email = text.match(/[\w.%+-]+@[\w.-]+\.[a-z]{2,}/i);
  const website = text.match(/(?:https?:\/\/|www\.)[a-z\d.-]+(?:[/?#][a-z\d._~:/?#%&=+@!$'()*,-]*)?/i);
  if (email) result.email = email[0];
  if (website) result.website = website[0].replace(/[.,)]+$/, '');
  const phoneLine = lines.find((line) => /(?:TEL|電話|携帯|mobile)/i.test(line) && /\d/.test(line));
  const phonePattern = /(?:\+81[\s()-]*)?0?\d{1,4}[\s().\-‐‑−ー]+\d{1,4}[\s).\-‐‑−ー]+\d{3,4}/;
  const phone = phoneLine?.match(phonePattern) ?? phoneLine?.match(/0\d{9,10}/) ??
    lines.filter((line) => !/fax/i.test(line)).map((line) => line.match(phonePattern)).find(Boolean);
  if (phone) result.phone = phone[0];

  const addressStart = lines.findIndex((line) => /〒\s*\d{3}|^\d{3}-\d{4}|東京都|北海道|(?:京都|大阪)府|.{2,3}県/.test(line));
  const addressLines: string[] = [];
  if (addressStart >= 0) {
    addressLines.push(lines[addressStart]);
    const next = lines[addressStart + 1];
    if (next && (/^〒?\s*\d{3}-\d{4}$/.test(lines[addressStart]) || /^.{1,20}(?:市|区|町|丁目|ビル)/.test(next)) &&
        !/@|(?:TEL|FAX|http|電話)/i.test(next)) addressLines.push(next);
    result.address = addressLines.join(' ');
  }
  const candidates = lines.filter((line) => !addressLines.includes(line) &&
    !/@|(?:https?:\/\/|www\.)|(?:TEL|FAX|電話|携帯|mobile)[\s:：.]*[+(\d]|^〒|^\+?\d/i.test(line));
  function take(pattern: RegExp) {
    const index = candidates.findIndex((line) => pattern.test(line));
    if (index >= 0) return candidates.splice(index, 1)[0];
  }
  const company = take(/株式会社|有限会社|合同会社|一般社団法人|公益財団法人|\b(?:Co\.|Ltd\b|Inc\b|Corp\b|LLC\b)/i);
  const department = take(/(?:部|局|室|課|グループ|チーム|センター)$|\b(?:Division|Department)\b/i);
  const title = take(/代表取締役|取締役|社長|専務|常務|部長|課長|係長|主任|マネージャー|リーダー|Director|Manager|President|CEO|CTO|CFO|COO|Engineer|エンジニア|営業|開発|Designer|デザイナー/i);
  const name = take(/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々ー]{1,8}(?:\s+[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々ー]{1,8})?$/u) ??
    take(/^\p{Lu}[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]+)+$/u);
  if (company) result.company = company;
  if (department) result.department = department;
  if (title) result.title = title;
  if (name) result.name = name;
  return result;
}
