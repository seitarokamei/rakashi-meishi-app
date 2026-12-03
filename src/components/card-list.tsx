import Link from 'next/link';
import { ChevronRight, ContactRound, Search } from 'lucide-react';
import type { BusinessCard } from '@/lib/types';

export function CardList({ cards, searching }: { cards: BusinessCard[]; searching: boolean }) {
  if (!cards.length) {
    const Icon = searching ? Search : ContactRound;
    return <div className="empty-state">
      <span className="empty-icon"><Icon size={32} strokeWidth={1.6} aria-hidden /></span>
      <h3>{searching ? '該当する名刺がありません' : '最初の名刺を登録しましょう'}</h3>
      <p>{searching ? '氏名や会社名の一部でも検索できます。' : '名刺を撮影すると、氏名や連絡先を読み取ります。'}</p>
      <Link className="subtle-link" href={searching ? '/' : '/cards/new'}>{searching ? 'すべての名刺を表示' : '名刺を登録'}</Link>
    </div>;
  }
  return <ul className="contact-list">
    {cards.map((card) => <li key={card.id}>
      <Link className="contact-row" href={'/cards/' + card.id} prefetch={false}>
        <span className="initial" aria-hidden>{Array.from(card.name.trim())[0] || '名'}</span>
        <div className="contact-summary"><strong>{card.name}</strong><span>{[card.company, card.department, card.title].filter(Boolean).join(' · ') || card.email || card.phone || '所属未登録'}</span></div>
        <span className="row-email">{card.email}</span><ChevronRight size={17} aria-hidden />
      </Link>
    </li>)}
  </ul>;
}
