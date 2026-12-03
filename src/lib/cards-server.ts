import { createSupabaseServerClient } from './supabase-server';
import type { BusinessCard } from './types';

export async function getBusinessCardPage(query: string, page: number, pageSize: number) {
  const client = await createSupabaseServerClient();
  const start = (page - 1) * pageSize;
  const term = query.trim();
  const request = term
    ? client.rpc('search_meishi_cards', { search_term: term }, { count: 'exact' })
    : client.from('business_cards').select('*', { count: 'exact' });
  const { data, count, error } = await request.order('created_at', { ascending: false })
    .order('id').range(start, start + pageSize - 1);
  if (error?.code === 'PGRST103' && start > 0) return { cards: [] as BusinessCard[], count: count ?? 0 };
  if (error) throw error;
  return { cards: (data || []) as BusinessCard[], count: count ?? 0 };
}

export async function getBusinessCard(id: string): Promise<BusinessCard | null> {
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) return null;
  const client = await createSupabaseServerClient();
  const { data, error } = await client.from('business_cards').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}
