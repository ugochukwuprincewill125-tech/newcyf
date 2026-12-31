import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallbackTitle?: string },
  State
> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): State {
    const message = error instanceof Error ? error.message : 'An unexpected error occurred.';
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error('Application render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7FF] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#E2E5F2] bg-white p-8 text-center space-y-4 shadow-[0_12px_36px_-20px_rgba(11,16,46,0.18)]">
            <div className="mx-auto h-11 w-11 rounded-full bg-red-50 flex items-center justify-center text-red-600 font-bold text-lg">!</div>
            <h1 className="font-display text-xl font-bold text-[#0B102E]">
              {this.props.fallbackTitle || 'Something went wrong'}
            </h1>
            <p className="text-sm text-slate-600">
              The page encountered an error. Please refresh. If the problem continues, contact a fellowship administrator.
            </p>
            <p className="text-xs text-slate-500 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary px-5 py-2.5"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
