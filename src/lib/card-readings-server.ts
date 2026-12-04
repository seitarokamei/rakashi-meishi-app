import path from 'node:path';
import kuromoji from 'kuromoji';
import type { IpadicFeatures, Tokenizer } from 'kuromoji';
import { companyIndexText, toHiragana } from './card-index';
import type { DirectoryCard } from './types';

type Dictionary = Tokenizer<IpadicFeatures>;
let dictionary: Promise<Dictionary | null> | undefined;

function getDictionary() {
  dictionary ??= new Promise<Dictionary | null>((resolve) => {
    const dicPath = path.join(process.cwd(), 'node_modules', 'kuromoji', 'dict');
    kuromoji.builder({ dicPath }).build((error, tokenizer) => {
      if (error) {
        // Keep the directory usable if a deployment is missing its dictionaries.
        console.error('名刺索引用の読み辞書を読み込めませんでした。');
        dictionary = undefined;
        resolve(null);
      } else resolve(tokenizer);
    });
  });
  return dictionary;
}

export async function addDirectoryReadings(rows: DirectoryCard[]): Promise<DirectoryCard[]> {
  // Cache repeated names only for this request. The shared dictionary contains no card data.
  const words = new Set<string>();
  for (const row of rows) {
    if (!row.name_kana?.trim()) words.add(row.name.trim());
    if (row.company && !row.company_kana?.trim()) words.add(companyIndexText(row.company));
  }
  const kanji = [...words].filter((word) => /\p{Script=Han}/u.test(word));
  if (!kanji.length) return rows;
  const tokenizer = await getDictionary();
  if (!tokenizer) return rows;
  const readings = new Map<string, string>();
  for (const word of kanji) {
    const result = tokenizer.tokenize(word).map((token) =>
      /\p{Script=Han}/u.test(token.surface_form) && token.reading && token.reading !== '*'
        ? token.reading : token.surface_form).join('');
    readings.set(word, toHiragana(result));
  }
  return rows.map((row) => ({
    ...row,
    name_kana: row.name_kana?.trim() || readings.get(row.name.trim()) || null,
    company_kana: row.company_kana?.trim() || readings.get(companyIndexText(row.company || '')) || null,
  }));
}
