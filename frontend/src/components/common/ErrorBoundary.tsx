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
        <div className="min-h-screen bg-[#F5F8FC] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-[#E3EAF3] bg-white p-8 text-center space-y-4">
            <div className="mx-auto h-10 w-10 rounded-full bg-red-50 flex items-center justify-center text-red-600 font-bold">!</div>
            <h1 className="font-display text-xl font-bold text-[#17243A]">
              {this.props.fallbackTitle || 'Something went wrong'}
            </h1>
            <p className="text-sm text-[#526075]">
              The page encountered an error. Please refresh. If the problem continues, contact a fellowship administrator.
            </p>
            <p className="text-xs text-[#526075] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center px-5 py-2.5 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A]"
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
