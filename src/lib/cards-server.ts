import { createSupabaseServerClient } from './supabase-server';
import { addDirectoryReadings } from './card-readings-server';
import type { BusinessCard, DirectoryCard } from './types';

export async function getDirectoryCards(): Promise<DirectoryCard[]> {
  const client = await createSupabaseServerClient();
  const rows: DirectoryCard[] = [];
  let after: string | undefined;
  // A UUID cursor works even if PostgREST is configured to return fewer rows than requested.
  for (;;) {
    let query = client.from('business_cards')
      .select('id,name,company,name_kana,company_kana,email,phone,title,address,department', after ? {} : { count: 'exact' })
      .order('id').limit(500);
    if (after) query = query.gt('id', after);
    const { data, error, count } = await query;
    if (error) throw error;
    if (!data.length) break;
    rows.push(...data);
    // The first response can establish that the entire list fits on one page.
    // Beyond it, read to exhaustion: another member may have added or deleted a card.
    if (!after && count === data.length) break;
    after = data[data.length - 1].id;
  }
  return addDirectoryReadings(rows);
}

export async function getBusinessCard(id: string): Promise<BusinessCard | null> {
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) return null;
  const client = await createSupabaseServerClient();
  const { data, error } = await client.from('business_cards').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}
