'use client';

import { createBrowserClient } from '@supabase/ssr';
import { CARD_IMAGE_BUCKET, getCardImageKey } from './card-image';
import type { BusinessCard, BusinessCardInsert, BusinessCardUpdate } from './types';

export function createSupabaseBrowserClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}

export async function createBusinessCard(card: BusinessCardInsert, id: string = crypto.randomUUID()): Promise<BusinessCard> {
  const client = createSupabaseBrowserClient();
  const { data, error } = await client.from('business_cards').insert({ ...card, id }).select().single();
  if (!error) return data;
  if (error.code === '23505') {
    const { data: saved } = await client.from('business_cards').select('*').eq('id', id).maybeSingle();
    if (saved && Object.entries(card).every(([field, value]) => saved[field] === value)) return saved;
  }
  throw error;
}

export async function updateBusinessCard(id: string, card: BusinessCardUpdate, lastUpdatedAt: string): Promise<BusinessCard> {
  const { data, error } = await createSupabaseBrowserClient().from('business_cards')
    .update(card).eq('id', id).eq('updated_at', lastUpdatedAt).select().maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('この名刺は更新または削除されています。読み込み直してご確認ください。');
  return data;
}

export async function deleteBusinessCard(id: string, lastUpdatedAt: string): Promise<void> {
  const { data, error } = await createSupabaseBrowserClient().from('business_cards')
    .delete().eq('id', id).eq('updated_at', lastUpdatedAt).select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('この名刺は更新または削除されています。読み込み直してご確認ください。');
}

export async function uploadCardImage(file: File): Promise<string> {
  const extension = file.name.match(/\.([a-z0-9]{1,6})$/i)?.[1]?.toLowerCase() ?? 'jpg';
  const key = `${crypto.randomUUID()}.${extension}`;
  const { error } = await createSupabaseBrowserClient().storage.from(CARD_IMAGE_BUCKET)
    .upload(key, file, { upsert: false, cacheControl: '0' });
  if (error) throw error;
  return key;
}

export async function deleteCardImage(value: string): Promise<void> {
  const key = getCardImageKey(value);
  if (!key) return;
  const { error } = await createSupabaseBrowserClient().storage.from(CARD_IMAGE_BUCKET).remove([key]);
  if (error) throw error;
}
