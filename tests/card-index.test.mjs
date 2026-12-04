import assert from 'node:assert/strict';
import test from 'node:test';
import { getCardIndex } from '../src/lib/card-index.ts';

const contacts = [
  { id: '1', company: '株式会社山田商会', company_kana: 'ヤマダショウカイ', name: '佐藤 花子', name_kana: 'サトウ ハナコ' },
  { id: '2', company: '㈱Ａｌｐｈａ', company_kana: null, name: '原田 太郎', name_kana: 'ハラダ タロウ' },
  { id: '3', company: null, company_kana: null, name: 'Zoë', name_kana: null },
  { id: '4', company: 'ガーデン合同会社', company_kana: null, name: '林', name_kana: 'りん' },
];

function groups(mode) {
  return getCardIndex(contacts, mode).map(({ key, entries }) => [key, entries.map((entry) => entry.id)]);
}

test('company index ignores corporate forms and normalizes kana and full-width initials', () => {
  assert.deepEqual(groups('company'), [['か', ['4']], ['や', ['1']], ['A', ['2']], ['その他', ['3']]]);
});

test('person index follows the specified reading and includes contacts without a company', () => {
  assert.deepEqual(groups('name'), [['さ', ['1']], ['は', ['2']], ['ら', ['4']], ['Z', ['3']]]);
});
