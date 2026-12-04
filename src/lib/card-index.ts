import type { CardIndexEntry } from './types';

export type { CardIndexEntry } from './types';
export type IndexMode = 'company' | 'name';

const kanaRows: ReadonlyArray<readonly [string, string]> = [
  ['あ', 'ぁあぃいぅうぇえぉお'], ['か', 'かきくけこゕゖ'], ['さ', 'さしすせそ'],
  ['た', 'たちっつてと'], ['な', 'なにぬねの'], ['は', 'はひふへほ'],
  ['ま', 'まみむめも'], ['や', 'ゃやゅゆょよ'], ['ら', 'らりるれろ'], ['わ', 'ゎわゐゑをん'],
];
export const INDEX_KEYS = [...kanaRows.map(([key]) => key), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'その他'];
const collator = new Intl.Collator('ja', { numeric: true });
const corporateForms = [
  '株式会社', '有限会社', '合同会社', '合名会社', '合資会社', '医療法人社団', '医療法人財団',
  '医療法人', '学校法人', '一般社団法人', '公益社団法人', '一般財団法人', '公益財団法人',
  '社会福祉法人', '特定非営利活動法人', 'NPO法人', 'かぶしき[がか]いしゃ', 'ゆうげんがいしゃ',
  'ごうどうがいしゃ', 'ごうめいがいしゃ', 'ごうしがいしゃ', '\\((?:株|有|同|資|名|医|学|社|財)\\)',
].join('|');
const corporateEdges = new RegExp(`^(?:${corporateForms})\\s*|\\s*(?:${corporateForms})$`, 'gi');

export function toHiragana(text: string) {
  return text.normalize('NFKC').replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

export function companyIndexText(text: string) {
  const value = toHiragana(text).trim();
  return value.replace(corporateEdges, '').trim() || value;
}

function indexKey(value: string): string {
  // Decomposition joins voiced/semi-voiced kana and accented Latin initials with their base.
  const first = value.trimStart().normalize('NFD')[0];
  if (!first) return 'その他';
  if (/^[a-z]$/i.test(first)) return first.toUpperCase();
  return kanaRows.find(([, letters]) => letters.includes(first))?.[0] ?? 'その他';
}

function reading(card: CardIndexEntry, mode: IndexMode) {
  if (mode === 'company') return companyIndexText(card.company_kana?.trim() || card.company || '');
  return toHiragana(card.name_kana?.trim() || card.name).trim();
}

export function getCardIndex<T extends CardIndexEntry>(rows: readonly T[], mode: IndexMode) {
  const ordered = rows.map((entry) => ({
    entry,
    primary: reading(entry, mode),
    secondary: reading(entry, mode === 'company' ? 'name' : 'company'),
  })).sort((a, b) => collator.compare(a.primary, b.primary) ||
    collator.compare(a.secondary, b.secondary) || a.entry.id.localeCompare(b.entry.id));
  const byKey = new Map<string, T[]>();
  for (const { entry, primary } of ordered) {
    const key = indexKey(primary);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key)!.push(entry);
  }
  return INDEX_KEYS.flatMap((key) => {
    const entries = byKey.get(key);
    return entries ? [{ key, label: key, entries }] : [];
  });
}
