import { CARD_IMAGE_BUCKET, getCardImageKey } from '@/lib/card-image';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get('key');
  const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" };
  if (!key || getCardImageKey(key) !== key) return new Response(null, { status: 400, headers });
  const client = await createSupabaseServerClient();
  const { data: member, error: accessError } = await client.rpc('is_meishi_member');
  if (accessError || member !== true) return new Response(null, { status: 403, headers });
  const { data, error } = await client.storage.from(CARD_IMAGE_BUCKET).download(key);
  if (error || !data) return new Response(null, { status: 404, headers });
  return new Response(data, { headers: { ...headers, 'Content-Type': data.type || 'application/octet-stream' } });
}
