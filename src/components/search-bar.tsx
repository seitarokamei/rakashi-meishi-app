'use client';

import { useState } from 'react';
import { Search, X } from 'lucide-react';

export function SearchBar({ query, onSearch }: { query: string; onSearch: (value: string) => void }) {
  const [draft, setDraft] = useState(query);
  return (
    <form role="search" className="directory-search" onSubmit={(event) => {
      event.preventDefault();
      onSearch(draft.trim());
    }}>
      <Search size={20} aria-hidden />
      <label className="sr-only" htmlFor="directory-query">共有名刺を検索</label>
      <input id="directory-query" name="q" type="search" value={draft} maxLength={200}
        placeholder="会社名・氏名・メールなど" enterKeyHint="search"
        onChange={(event) => setDraft(event.target.value)} />
      {(draft || query) && <button type="button" className="clear-search" aria-label="検索を解除"
        onClick={() => { setDraft(''); onSearch(''); }}><X size={16} aria-hidden /></button>}
      <button type="submit">検索</button>
    </form>
  );
}
