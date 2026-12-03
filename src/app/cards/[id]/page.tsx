import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, Mail, Pencil, Phone } from 'lucide-react';
import { getBusinessCard } from '@/lib/cards-server';
import { getCardImageSrc } from '@/lib/card-image';
import { composeLinks, websiteLink } from '@/lib/contact-links';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { DeleteCardButton } from './delete-button';

function Info({ label, value, href }: { label: string; value: string | null; href?: string }) {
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
  const mail = composeLinks(card.email, user?.email);
  const image = card.image_url ? getCardImageSrc(card.image_url) : null;
  const role = [card.department, card.title].filter(Boolean).join(' · ');
  const tel = card.phone && /^[+()\d\s.\-ー]+$/.test(card.phone) ? 'tel:' + card.phone.replace(/[^+\d]/g, '') : undefined;
  return <article className="detail-page">
    <div className="detail-toolbar"><Link href="/" className="back-link"><ArrowLeft size={17} />名刺一覧</Link>
      <Link className="edit-link" href={'/cards/' + id + '/edit'}><Pencil size={16} />編集</Link>
    </div>
    <div className="contact-profile">
      <span aria-hidden className="profile-initial">{Array.from(card.name.trim())[0] || '名'}</span>
      <div>{card.company && <p>{card.company}</p>}<h1>{card.name}</h1>{role && <p>{role}</p>}</div>
    </div>
    <section className="directory-panel detail-section">
      <h2>連絡先</h2>
      {mail ? <div className="mail-actions">
        <a className="action-primary" href={mail.gmail} target="_blank" rel="noreferrer"><Mail size={19} aria-hidden />Gmailで作成</a>
        <a className="subtle-link" href={mail.mailto}>端末のメールアプリで開く</a>
      </div> : <p className="no-email">{card.email ? 'メールアドレスを編集するとGmailで作成できます。' : 'メールアドレスを登録するとGmailで作成できます。'}</p>}
      <dl className="info-list">
        <Info label="メール" value={card.email} href={mail?.gmail} />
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
