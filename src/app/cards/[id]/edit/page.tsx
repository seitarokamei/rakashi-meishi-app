import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { CardForm } from '@/components/card-form';
import { getBusinessCard } from '@/lib/cards-server';

export default async function EditCardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await getBusinessCard(id);
  if (!card) notFound();

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href={`/cards/${id}`} className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-slate-600 hover:text-teal-800">
        <ArrowLeft className="size-4" aria-hidden="true" /> 名刺の詳細
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">名刺を編集</h1>
      <CardForm card={card} />
    </div>
  );
}
