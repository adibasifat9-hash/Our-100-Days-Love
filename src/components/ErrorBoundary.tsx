import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="ambient-canvas min-h-[100dvh] w-full flex items-center justify-center p-6">
          <div className="max-w-[360px] w-full rounded-[28px] bg-white/85 border border-white shadow-xl p-6 text-center space-y-4">
            <h1 className="font-display-bn text-[26px] text-[#6A1019]">
              পেজটি আবার লোড করুন
            </h1>
            <p className="font-sans-bn text-[14px] text-[#5E2A26] leading-relaxed">
              একটু সমস্যা হয়েছে। নিচের বাটনে চাপ দিলে সব ঠিক হয়ে যাবে।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[46px] rounded-full bg-[#7D0E1A] text-[#FFF7EE] font-sans-bn font-semibold text-[14px] active:scale-[0.97] transition-transform cursor-pointer"
            >
              আবার লোড করুন
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
