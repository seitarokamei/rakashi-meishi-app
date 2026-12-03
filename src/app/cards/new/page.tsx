import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CardForm } from '@/components/card-form';

export default function NewCardPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href="/" className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-slate-600 hover:text-teal-800">
        <ArrowLeft className="size-4" aria-hidden="true" /> 名刺一覧
      </Link>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">名刺を登録</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">写真から自動入力できます。手入力での登録も可能です。</p>
      </div>
      <CardForm />
    </div>
  );
}
