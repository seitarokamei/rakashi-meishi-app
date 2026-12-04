'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUp, Building2, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, ContactRound, Search, UserRound, X } from 'lucide-react';
import { SearchBar } from '@/components/search-bar';
import { ComposeEmailActions } from '@/components/compose-email-actions';
import { INDEX_KEYS, getCardIndex, toHiragana } from '@/lib/card-index';
import { getEmailRecipients } from '@/lib/contact-links';
import type { DirectoryCard } from '@/lib/types';

type Mode = 'company' | 'name';
const modes = [
  { mode: 'company' as const, label: '会社名', Icon: Building2 },
  { mode: 'name' as const, label: '人物名', Icon: UserRound },
];
const pageSize = 30;
const alphabet = INDEX_KEYS.filter((key) => /^[A-Z]$/.test(key));
const kana = INDEX_KEYS.filter((key) => !alphabet.includes(key) && key !== 'その他');

function searchable(value: string) {
  return toHiragana(value).toLocaleLowerCase('ja');
}

function matches(card: DirectoryCard, term: string) {
  return [card.name, card.company, card.name_kana, card.company_kana, card.email, card.phone,
    card.department, card.title, card.address].some((value) => value && searchable(value).includes(term));
}

function updateAddress(query: string, page: number) {
  const url = new URL(window.location.href);
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  if (page > 1) url.searchParams.set('page', String(page));
  else url.searchParams.delete('page');
  window.history.replaceState(window.history.state, '', url);
}

function DirectoryRow({ card, checked, toggle }: {
  card: DirectoryCard; checked: boolean; toggle: (id: string) => void;
}) {
  const valid = getEmailRecipients(card.email).length > 0;
  const company = card.company?.trim() || '会社名未登録';
  const name = card.name.trim() || '氏名未登録';
  return (
    <li className="directory-entry" data-checked={checked}>
      <div className="directory-entry-identity">
        <p className="directory-company">{company}</p>
        <div className="directory-person-line">
          <Link className="directory-person" href={'/cards/' + card.id} prefetch={false}
            aria-label={company + ' ' + name + 'の名刺詳細'}>{name}</Link>
          <label className="recipient-check" title={valid ? 'メールの宛先に選択' : undefined}>
            <input type="checkbox" checked={checked} disabled={!valid}
              aria-label={company + ' ' + name + 'をメールの宛先に選択'}
              aria-describedby={'email-' + card.id} onChange={() => toggle(card.id)} />
          </label>
        </div>
      </div>
      <span id={'email-' + card.id} className={'directory-address' + (valid ? '' : ' unavailable')}>
        {valid ? card.email : card.email?.trim() ? 'メールアドレスの形式を確認' : 'メールアドレス未登録'}
      </span>
      <ChevronRight size={18} aria-hidden className="directory-row-arrow" />
    </li>
  );
}

export function CardList({ cards, sender, initialQuery, initialPage }: {
  cards: DirectoryCard[]; sender?: string; initialQuery: string; initialPage: number;
}) {
  const [mode, setMode] = useState<Mode>('company');
  const [query, setQuery] = useState(initialQuery);
  const [groupKey, setGroupKey] = useState<string | null>(null);
  const [page, setPage] = useState(initialPage);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const allGroups = useMemo(() => getCardIndex(cards, mode), [cards, mode]);
  const groups = useMemo(() => {
    const term = searchable(query);
    if (!term) return allGroups;
    return allGroups.map((group) => ({ ...group, entries: group.entries.filter((card) => matches(card, term)) }))
      .filter((group) => group.entries.length);
  }, [allGroups, query]);
  const groupSizes = new Map(groups.map((group) => [group.key, group.entries.length]));
  const visibleGroups = groupKey ? groups.filter((group) => group.key === groupKey) : groups;
  const count = visibleGroups.reduce((total, group) => total + group.entries.length, 0);
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * pageSize;
  let groupStart = 0;
  const sections: typeof visibleGroups = [];
  for (const group of visibleGroups) {
    const from = Math.max(0, pageStart - groupStart);
    const to = Math.min(group.entries.length, pageStart + pageSize - groupStart);
    groupStart += group.entries.length;
    if (to > from) sections.push({ ...group, entries: group.entries.slice(from, to) });
  }

  const recipients = useMemo(() => cards.filter((card) => selected.has(card.id)), [cards, selected]);
  function toggle(id: string) {
    setSelected((previous) => {
      const updated = new Set(previous);
      if (updated.has(id)) updated.delete(id);
      else updated.add(id);
      return updated;
    });
  }
  function showGroup(key: string | null, revealResults = false) {
    setGroupKey(key);
    setPage(1);
    updateAddress(query, 1);
    if (revealResults) requestAnimationFrame(() => {
      const heading = resultHeading.current;
      if (!heading) return;
      const first = heading.closest('.directory-panel')?.querySelector('.directory-entry') ?? heading;
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      if (heading.getBoundingClientRect().top < top || first.getBoundingClientRect().bottom > top + (viewport?.height ?? window.innerHeight)) {
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: 'start' });
      }
    });
  }
  function switchMode(next: Mode) {
    if (mode === next) return;
    setMode(next);
    showGroup(null);
  }
  function search(next: string) {
    setQuery(next);
    setGroupKey(null);
    setPage(1);
    updateAddress(next, 1);
  }
  function turnPage(next: number) {
    setPage(next);
    updateAddress(query, next);
    resultHeading.current?.focus();
  }
  function indexButton(key: string) {
    return (
      <button key={key} type="button" disabled={!groupSizes.has(key)} aria-pressed={groupKey === key}
        aria-label={key + 'の名刺 ' + (groupSizes.get(key) ?? 0) + '件'} onClick={() => showGroup(key, true)}>
        {key}
      </button>
    );
  }

  return (
    <>
      <section id="directory-recipients" tabIndex={-1} className="recipient-bar" aria-label="メールの宛先">
        <div className="recipient-bar-summary">
          <span className="recipient-count" role="status"><CheckCheck size={18} aria-hidden />
            <span>選択中 <strong>{recipients.length.toLocaleString('ja-JP')}</strong> 人</span>
          </span>
          {recipients.length > 0 && <button type="button" className="clear-recipients" onClick={() => setSelected(new Set())}>全解除</button>}
        </div>
        <ComposeEmailActions directory recipients={recipients.map((card) => card.email)} sender={sender} />
        {recipients.length > 0 && <details className="selected-recipients"><summary>選択した人を確認</summary>
          <ul>{recipients.map((card) => <li key={card.id}>
            <span>{card.company && card.company + ' · '}{card.name}</span>
            <button type="button" aria-label={card.name + 'を宛先から外す'} onClick={() => toggle(card.id)}><X size={15} aria-hidden /></button>
          </li>)}</ul>
        </details>}
      </section>

      <section className="directory-browser" aria-label="名刺を探す">
        <div className="directory-tabs" role="tablist" aria-label="名刺の並べ方">
          {modes.map(({ mode: key, label, Icon }, index) => (
            <button key={key} id={'tab-' + key} type="button" role="tab" aria-selected={mode === key}
              aria-controls="directory-results" tabIndex={mode === key ? 0 : -1}
              ref={(button) => { tabs.current[index] = button; }} onClick={() => switchMode(key)}
              onKeyDown={(event) => {
                if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const target = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index;
                switchMode(modes[target].mode);
                tabs.current[target]?.focus();
              }}>
              <Icon aria-hidden size={18} />{label}
            </button>
          ))}
        </div>
        <div id="directory-results" role="tabpanel" aria-labelledby={'tab-' + mode} className="directory-tab-content">
          <SearchBar key={query} query={query} onSearch={search} />
          <fieldset className="directory-index">
            <legend>頭文字で絞り込み</legend>
            <div className="index-keys">
              <button className="index-all" type="button" aria-pressed={!groupKey} onClick={() => showGroup(null, true)}>すべて</button>
              {kana.map(indexButton)}
              {indexButton('その他')}
            </div>
            <details className="latin-index">
              <summary>英字 A–Z{groupKey && /^[A-Z]$/.test(groupKey) && '（' + groupKey + '）'}<ChevronDown size={14} aria-hidden /></summary>
              <div className="index-keys">{alphabet.map(indexButton)}</div>
            </details>
          </fieldset>

          <div className="directory-panel">
            <div className="panel-heading">
              <div className="panel-title"><ContactRound size={18} aria-hidden />
                <h2 ref={resultHeading} tabIndex={-1}>{query ? '検索結果' : groupKey ? groupKey + 'の名刺' : 'すべての名刺'}</h2>
                <span className="count" aria-live="polite">{count.toLocaleString('ja-JP')} 件</span>
              </div>
            </div>
            {sections.map((section) => (
              <section key={section.key} className="directory-letter" aria-label={section.label + 'の名刺'}>
                <h3>{section.label}</h3>
                <ul>{section.entries.map((card) =>
                  <DirectoryRow key={card.id} card={card} checked={selected.has(card.id)} toggle={toggle} />
                )}</ul>
              </section>
            ))}
            {!count && <div className="empty-state">
              <span className="empty-icon">{cards.length ? <Search size={28} aria-hidden /> : <ContactRound size={28} aria-hidden />}</span>
              <h3>{cards.length ? '該当する名刺がありません' : '最初の名刺を登録しましょう'}</h3>
              {cards.length ? <button type="button" className="subtle-link" onClick={() => search('')}>すべての名刺を表示</button>
                : <Link className="subtle-link" href="/cards/new">名刺を登録</Link>}
            </div>}
            {recipients.length > 0 && count > 5 && <a className="return-to-recipients" href="#directory-recipients"><ArrowUp size={16} aria-hidden />選択した {recipients.length} 人のメール作成へ</a>}
            {pageCount > 1 && <nav className="directory-pages" aria-label="名刺のページ">
              <button type="button" disabled={currentPage === 1} onClick={() => turnPage(currentPage - 1)}><ChevronLeft size={16} aria-hidden />前へ</button>
              <span>{currentPage} / {pageCount}</span>
              <button type="button" disabled={currentPage === pageCount} onClick={() => turnPage(currentPage + 1)}>次へ<ChevronRight size={16} aria-hidden /></button>
            </nav>}
          </div>
        </div>
      </section>
    </>
  );
}
