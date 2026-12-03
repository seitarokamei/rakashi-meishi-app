import Link from 'next/link';
import { Camera, ChevronLeft, ChevronRight, ContactRound } from 'lucide-react';
import { CardList } from '@/components/card-list';
import { SearchBar } from '@/components/search-bar';
import { getBusinessCardPage } from '@/lib/cards-server';

const pageSize = 30;

function listLink(query: string, page: number) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (page > 1) params.set('page', String(page));
  return params.size ? '/?' + params : '/';
}

export default async function HomePage({ searchParams }: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const params = await searchParams;
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 200) : '';
  const n = Number(params.page);
  const page = Number.isSafeInteger(n) && n > 0 && n < 1_000_000 ? n : 1;
  const { cards, count } = await getBusinessCardPage(query, page, pageSize);
  const pages = Math.ceil(count / pageSize);
  const outside = page > 1 && !cards.length;
  return <div className="directory">
    <div className="page-heading">
      <div><h1>共有名刺帳</h1><p>登録した名刺から、連絡先を探せます。</p></div>
      <Link href="/cards/new" className="action-primary"><Camera size={20} aria-hidden />名刺を登録</Link>
    </div>
    <SearchBar key={query} query={query} />
    <section aria-label="名刺一覧" className="directory-panel">
      <div className="panel-heading">
        <div className="panel-title"><ContactRound size={19} aria-hidden /><h2>{query ? '検索結果' : 'すべての名刺'}</h2><span className="count">{count.toLocaleString('ja-JP')} 件</span></div>
        {cards.length > 0 && <span className="order-note">登録日が新しい順</span>}
      </div>
      {outside ? <div className="empty-state"><p>このページには名刺がありません。</p><Link href={listLink(query, 1)}>最初のページへ</Link></div> : <CardList cards={cards} searching={Boolean(query)} />}
      {pages > 1 && !outside && <nav aria-label="名刺のページ" className="pagination">
        {page > 1 ? <Link href={listLink(query, page - 1)}><ChevronLeft size={18} />前へ</Link> : <span />}
        <span>{page} / {pages}</span>
        {page < pages ? <Link href={listLink(query, page + 1)}>次へ<ChevronRight size={18} /></Link> : <span />}
      </nav>}
    </section>
  </div>;
}
