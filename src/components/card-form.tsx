'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ContactRound, Expand, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';

import { ImageOcrUpload } from './image-ocr-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getCardImageSrc } from '@/lib/card-image';
import { createBusinessCard, updateBusinessCard, uploadCardImage } from '@/lib/supabase';
import type { BusinessCard, BusinessCardInsert, OcrResult } from '@/lib/types';

const fields = [
  { key: 'company', label: '会社名', type: 'text' },
  { key: 'name', label: '氏名', type: 'text' },
  { key: 'company_kana', label: '会社名のふりがな', type: 'text' },
  { key: 'name_kana', label: '氏名のふりがな', type: 'text' },
  { key: 'email', label: 'メールアドレス', type: 'email' },
  { key: 'phone', label: '電話番号', type: 'tel' },
  { key: 'department', label: '部署', type: 'text' },
  { key: 'title', label: '役職', type: 'text' },
  { key: 'website', label: 'ウェブサイト', type: 'text' },
  { key: 'address', label: '住所', type: 'text' },
] as const;

function initialForm(card?: BusinessCard): BusinessCardInsert {
  return {
    name: card?.name ?? '',
    name_kana: card?.name_kana ?? null,
    company: card?.company ?? null,
    company_kana: card?.company_kana ?? null,
    department: card?.department ?? null,
    title: card?.title ?? null,
    email: card?.email ?? null,
    phone: card?.phone ?? null,
    address: card?.address ?? null,
    website: card?.website ?? null,
    notes: card?.notes ?? null,
    image_url: card?.image_url ?? null,
  };
}

export function CardForm({ card }: { card?: BusinessCard }) {
  const router = useRouter();
  const [form, setForm] = useState(() => initialForm(card));
  const [photo, setPhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const savingLock = useRef(false);
  const newId = useRef<string | null>(null);
  const uploaded = useRef<{ file: File; path: string } | null>(null);
  const editedFields = useRef(new Set<keyof BusinessCardInsert>());
  const originalImage = card && getCardImageSrc(card.image_url);

  function change(key: keyof BusinessCardInsert, value: string) {
    editedFields.current.add(key);
    setForm((previous) => ({ ...previous, [key]: key === 'name' ? value : value || null }));
  }

  function applyScan(result: OcrResult) {
    const edited = new Set(editedFields.current);
    setForm((previous) => {
      const next = { ...previous };
      for (const { key } of fields) {
        if (edited.has(key)) continue;
        if (key === 'name') next.name = result.name ?? '';
        else next[key] = result[key] ?? null;
      }
      return next;
    });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingLock.current || busy) return;
    if (!form.name.trim()) {
      setError('氏名を入力してください。');
      event.currentTarget.querySelector<HTMLInputElement>('#name')?.focus();
      return;
    }
    savingLock.current = true;
    setSaving(true);
    setError('');
    try {
      let storedPath = form.image_url;
      if (photo) {
        if (uploaded.current?.file !== photo) {
          uploaded.current = { file: photo, path: await uploadCardImage(photo) };
        }
        storedPath = uploaded.current.path;
      }
      const payload = { ...form, name: form.name.trim(), name_kana: form.name_kana?.trim() || null,
        company_kana: form.company ? form.company_kana?.trim() || null : null, image_url: storedPath };
      // Retrying this form after a lost response must resolve to the same record.
      if (!card) newId.current ??= crypto.randomUUID();
      const saved = card
        ? await updateBusinessCard(card.id, payload, card.updated_at)
        : await createBusinessCard(payload, newId.current!);
      toast.success(card ? '名刺を更新しました' : '名刺を登録しました');
      router.replace(`/cards/${saved.id}`);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error && /[ぁ-んァ-ン一-龯]/.test(cause.message)
        ? cause.message : '保存できませんでした。通信状態とログインを確認して、もう一度お試しください。');
      savingLock.current = false;
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} autoComplete="off" className="space-y-5">
      <div className={`grid items-start gap-5 ${!card || originalImage ? 'lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]' : ''}`}>
        {!card && <div className="lg:sticky lg:top-6">
          <ImageOcrUpload disabled={saving} onBusy={setBusy}
            onPhoto={(selected) => { setPhoto(selected); applyScan({}); }}
            onResult={applyScan} />
        </div>}
        {originalImage && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-6">
            <h2 className="mb-3 font-semibold text-slate-900">登録時の名刺</h2>
            <div className="relative aspect-[1.7] overflow-hidden rounded-xl bg-slate-50">
              <Image src={originalImage} alt={`${card?.name}さんの名刺画像`} fill unoptimized className="object-contain" />
              <a href={originalImage} target="_blank" rel="noreferrer" className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg border bg-white px-3 py-2 text-xs font-medium">
                <Expand className="size-4" aria-hidden="true" /> 拡大
              </a>
            </div>
          </section>
        )}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="mb-5 flex items-center gap-2 font-semibold text-slate-900">
            <ContactRound aria-hidden="true" className="size-5 text-teal-700" />名刺情報
          </h2>
          <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
            {fields.map(({ key, label, type }) => (
              <div key={key} className={`space-y-2 ${key === 'email' || key === 'address' || key === 'website' || key === 'phone' ? 'sm:col-span-2' : ''}`}>
                <Label htmlFor={key} className="gap-2 text-sm text-slate-700">
                  {label}{key === 'name' && <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] text-teal-800">必須</span>}
                </Label>
                <Input id={key} name={key} type={type} required={key === 'name'} value={form[key] ?? ''}
                  placeholder={key.endsWith('_kana') ? '空欄なら自動で読みを判定' : undefined}
                  autoCapitalize={key === 'email' || key === 'website' ? 'none' : undefined}
                  inputMode={key === 'website' ? 'url' : undefined}
                  onChange={(event) => change(key, event.target.value)}
                  className="h-11 border-slate-300 text-slate-900" />
              </div>
            ))}
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="notes" className="text-sm text-slate-700">メモ</Label>
              <Textarea id="notes" name="notes" value={form.notes ?? ''} rows={3}
                onChange={(event) => change('notes', event.target.value)}
                placeholder="名刺を交換した場所や会話など" className="border-slate-300 text-base" />
            </div>
          </fieldset>
          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            {!saving && <Link href={card ? `/cards/${card.id}` : '/'} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-slate-600">キャンセル</Link>}
            <button type="submit" disabled={busy || saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
              {saving ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true"/> : <Check className="size-4" aria-hidden="true" />}
              {saving ? '保存中…' : card ? '変更を保存' : '名刺を保存'}
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}
