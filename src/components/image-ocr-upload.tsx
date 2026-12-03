'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Camera, Check, Expand, ImagePlus, LoaderCircle, RotateCw, ScanLine } from 'lucide-react';
import type { OcrResult } from '@/lib/types';

type Props = {
  disabled: boolean;
  onPhoto: (file: File) => void;
  onResult: (result: OcrResult) => void;
  onBusy: (busy: boolean) => void;
};

async function preparePhoto(file: File): Promise<File> {
  if (!file.size || file.size > 25 * 1024 * 1024) throw new Error('25MB以下の写真を選んでください。');
  if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|heic|heif|avif)$/i.test(file.name)) {
    throw new Error('名刺を撮影した画像ファイルを選んでください。');
  }
  const source = URL.createObjectURL(file);
  try {
    const photo = new window.Image();
    photo.src = source;
    try {
      await photo.decode();
    } catch {
      throw new Error('この端末で写真を開けませんでした。カメラで撮影するか、JPEG・PNGの写真を選んでください。');
    }
    const scale = Math.min(1, 2200 / Math.max(photo.naturalWidth, photo.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('画像を処理できませんでした。もう一度お試しください。');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.86));
    if (!jpeg || jpeg.size > 3 * 1024 * 1024) throw new Error('写真が大きすぎます。名刺の周囲を切り抜いてから選んでください。');
    return new File([jpeg], 'business-card.jpg', { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(source);
  }
}

export function ImageOcrUpload({ disabled, onPhoto, onResult, onBusy }: Props) {
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [dragging, setDragging] = useState(false);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function scan(source: File, retry = false) {
    if (disabled || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    onBusy(true);
    setState('loading');
    setMessage('');
    try {
      const image = retry ? source : await preparePhoto(source);
      if (controller.signal.aborted) return;
      if (!retry) {
        setFile(image);
        setPreview(URL.createObjectURL(image));
        onPhoto(image);
      }
      const response = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': image.type },
        body: image,
        signal: controller.signal,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result) {
        throw new Error(result?.error || '読み取りサービスに接続できませんでした。');
      }
      if (!controller.signal.aborted) {
        onResult(result);
        setState('done');
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setState('error');
        setMessage(error instanceof TypeError ? '通信に失敗しました。接続を確認してください。' : error instanceof Error ? error.message : '画像を読み取れませんでした。');
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        onBusy(false);
      }
    }
  }

  function select(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (selected) void scan(selected);
  }

  const busy = state === 'loading';
  return (
    <section aria-labelledby="capture-heading" aria-busy={busy}
      className={`rounded-2xl border p-5 transition-colors sm:p-6 ${dragging ? 'border-teal-600 bg-teal-50' : 'border-slate-200 bg-white'}`}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer.files[0]) void scan(event.dataTransfer.files[0]);
      }}>
      <div className="mb-4 flex items-center gap-2 text-slate-900">
        <ScanLine className="size-5 text-teal-700" aria-hidden="true" />
        <h2 id="capture-heading" className="font-semibold">名刺を読み取る</h2>
      </div>
      {preview && (
        <div className="relative mb-4 aspect-[1.75] overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <Image src={preview} alt="撮影した名刺" fill unoptimized className="object-contain" />
          <a href={preview} target="_blank" rel="noreferrer" className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg border bg-white px-3 py-2 text-xs font-medium text-slate-800">
            <Expand aria-hidden="true" className="size-4" /> 拡大
          </a>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={select} />
        <input ref={library} type="file" accept="image/*" hidden onChange={select} />
        <button type="button" disabled={busy || disabled} onClick={() => camera.current?.click()}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-teal-700 px-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
          <Camera className="size-4" aria-hidden="true" />{file ? '撮り直す' : 'カメラで撮影'}
        </button>
        <button type="button" disabled={busy || disabled} onClick={() => library.current?.click()}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
          <ImagePlus className="size-4" aria-hidden="true" /> 写真から選ぶ
        </button>
      </div>
      <div aria-live="polite" className="mt-3 text-sm leading-6">
        {state === 'idle' && <p className="text-slate-600">名刺がすべて写るように撮影してください。</p>}
        {busy && <p className="flex items-center gap-2 text-teal-800"><LoaderCircle aria-hidden="true" className="size-4 animate-spin"/>画像を読み取っています…</p>}
        {state === 'done' && <p className="flex items-start gap-2 text-teal-800"><Check aria-hidden="true" className="mt-1 size-4 shrink-0"/>画像と入力内容を照合して保存してください。</p>}
        {state === 'error' && (
          <div className="space-y-1">
            <p className="text-amber-900">{message} 手入力でも登録できます。</p>
            {file && <button type="button" disabled={disabled} onClick={() => void scan(file, true)} className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-teal-800">
              <RotateCw aria-hidden="true" className="size-4" /> 表示中の写真で再試行
            </button>}
          </div>
        )}
      </div>
    </section>
  );
}
