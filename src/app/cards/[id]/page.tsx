import Link from 'next/link';
import Image from 'next/image';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { ArrowLeft, Pencil, Phone } from 'lucide-react';
import { getBusinessCard } from '@/lib/cards-server';
import { getCardImageSrc } from '@/lib/card-image';
import { websiteLink } from '@/lib/contact-links';
import { ComposeEmailActions, ComposeEmailAddress } from '@/components/compose-email-actions';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { DeleteCardButton } from './delete-button';

function Info({ label, value, href }: { label: string; value: ReactNode; href?: string }) {
  if (!value) return null;
  return <div className="info-row"><dt>{label}</dt>
    <dd>{href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{value}</a> : value}</dd>
  </div>;
}

const dates = new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium', timeZone: 'Asia/Tokyo' });

export default async function CardDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [card, client] = await Promise.all([getBusinessCard(id), createSupabaseServerClient()]);
  if (!card) notFound();
  const { data: { user } } = await client.auth.getUser();
  const image = card.image_url ? getCardImageSrc(card.image_url) : null;
  const role = [card.department, card.title].filter(Boolean).join(' · ');
  const tel = card.phone && /^[+()\d\s.\-ー]+$/.test(card.phone) ? 'tel:' + card.phone.replace(/[^+\d]/g, '') : undefined;
  return <article className="detail-page">
    <div className="detail-toolbar"><Link href="/" className="back-link"><ArrowLeft size={17} />名刺一覧</Link>
      <Link className="edit-link" href={'/cards/' + id + '/edit'}><Pencil size={16} />編集</Link>
    </div>
    <div className="contact-profile">
      <span aria-hidden className="profile-initial">{Array.from(card.name.trim())[0] || '名'}</span>
      <div>
        <h1 className="profile-heading">
          {card.company && <span>{card.company}</span>}
          <span>{card.name}</span>
        </h1>
        {role && <p>{role}</p>}
      </div>
    </div>
    <section className="directory-panel detail-section">
      <h2>連絡先</h2>
      <div className="mt-4"><ComposeEmailActions recipients={card.email} sender={user?.email} /></div>
      <dl className="info-list">
        <Info label="メール" value={card.email && <ComposeEmailAddress address={card.email} sender={user?.email} />} />
        <Info label="電話番号" value={card.phone} href={tel} />
        <Info label="住所" value={card.address} />
        <Info label="ウェブサイト" value={card.website} href={websiteLink(card.website)} />
      </dl>
      {tel && <a href={tel} className="edit-link call-link"><Phone size={15} aria-hidden />電話をかける</a>}
    </section>
    {card.notes && <section className="directory-panel detail-section"><h2>メモ</h2><p className="note">{card.notes}</p></section>}
    {image && <section className="directory-panel detail-section"><h2>名刺画像</h2><div className="card-photo"><Image unoptimized src={image} alt={card.name + 'さんの名刺原本'} width={900} height={540} /></div></section>}
    <footer className="detail-footer"><p>登録 {dates.format(new Date(card.created_at))}<br />更新 {dates.format(new Date(card.updated_at))}</p><DeleteCardButton card={card} /></footer>
  </article>;
}
