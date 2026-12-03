import Form from 'next/form';
import Link from 'next/link';
import { Search, X } from 'lucide-react';

export function SearchBar({ query }: { query: string }) {
  return <Form action="/" role="search" className="directory-search">
    <Search size={21} aria-hidden />
    <label className="sr-only" htmlFor="directory-query">名刺を検索</label>
    <input id="directory-query" name="q" type="search" defaultValue={query} maxLength={200} placeholder="氏名・会社名・メール・電話番号で検索" enterKeyHint="search" />
    {query && <Link href="/" className="clear-search" aria-label="検索を解除"><X size={18} /></Link>}
    <button type="submit">検索</button>
  </Form>;
}
