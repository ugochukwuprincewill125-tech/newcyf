import React from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-20 rounded-lg bg-[#EAF1FB]/70 border border-[#E3EAF3]" />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-[#E3EAF3] bg-[#F5F8FC] px-6 py-12 text-center">
      <Inbox className="h-8 w-8 text-[#2456A4] mx-auto mb-3 opacity-75" />
      <h3 className="text-base font-semibold text-[#17243A]">{title}</h3>
      <p className="text-sm text-[#526075] mt-1 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const displayMessage = offline
    ? 'No internet connection. Please check your connection and try again.'
    : message;

  return (
    <div className="rounded-lg border border-red-200 bg-red-50/70 px-6 py-8 text-center" role="alert">
      <AlertTriangle className="h-7 w-7 text-red-600 mx-auto mb-2" />
      <p className="text-sm font-medium text-red-900">{displayMessage}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center px-4 py-2 rounded-lg text-xs font-semibold bg-[#123B78] text-white hover:bg-[#081D3A] transition-colors"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
