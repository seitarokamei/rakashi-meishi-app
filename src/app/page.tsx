import Link from 'next/link';
import { Camera } from 'lucide-react';
import { CardList } from '@/components/card-list';
import { getDirectoryCards } from '@/lib/cards-server';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import './directory.css';

export default async function HomePage({ searchParams }: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const client = await createSupabaseServerClient();
  const [cards, { data: { user } }, params] = await Promise.all([
    getDirectoryCards(), client.auth.getUser(), searchParams,
  ]);
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 200) : '';
  const page = Number(params.page);
  return (
    <div className="directory">
      <div className="page-heading">
        <h1>共有名刺帳</h1>
        <Link href="/cards/new" className="action-primary"><Camera size={19} aria-hidden />名刺を登録</Link>
      </div>
      <CardList cards={cards} sender={user?.email} initialQuery={query}
        initialPage={Number.isSafeInteger(page) && page > 0 ? page : 1} />
    </div>
  );
}
