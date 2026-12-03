import { LoginForm } from './login-form';

const messages: Record<string, string> = {
  denied: 'このアカウントには利用権限がありません。会社のメールアドレスをご確認ください。',
  expired: 'リンクの有効期限が切れているか、ログインを開始したブラウザと異なります。もう一度お試しください。',
  unavailable: '認証サービスに接続できません。少し時間をおいてお試しください。',
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  return <LoginForm googleEnabled={process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === 'true'} initialError={messages[reason ?? ''] ?? ''} />;
}
