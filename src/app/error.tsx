'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="directory-panel empty-state" role="alert">
    <h1>名刺を読み込めませんでした</h1>
    <p>通信状態を確認して、もう一度お試しください。</p>
    <button className="action-primary" onClick={reset}>再読み込み</button>
  </div>;
}
