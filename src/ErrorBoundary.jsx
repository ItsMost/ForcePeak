import React from 'react';

/** Shows a way back instead of a white page when a screen crashes or its file fails to download. */
export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Screen crashed:', error, info?.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="dark min-h-screen bg-pf-bg flex items-center justify-center p-4 font-sans" dir="rtl">
        <div className="w-full max-w-sm rounded-3xl border border-pf-border bg-pf-card p-6 text-center">
          <h1 className="mb-2 text-lg font-black text-white">الشاشة دي مفتحتش</h1>
          <p className="mb-5 text-sm leading-relaxed text-pf-text-muted">البرامج المحفوظة زي ما هي. اتأكد من النت واضغط الزرار.</p>
          <button type="button" onClick={() => window.location.reload()} className="w-full rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white">افتح التطبيق تاني</button>
        </div>
      </div>
    );
  }
}
