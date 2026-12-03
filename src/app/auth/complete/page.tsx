import type { Metadata } from 'next';
import { CompleteLogin } from './complete-login';

export const metadata: Metadata = { referrer: 'no-referrer', title: 'ログインを確認' };

export default function Page() {
  return <CompleteLogin />;
}
