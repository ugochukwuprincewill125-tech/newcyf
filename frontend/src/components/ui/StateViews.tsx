import React from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';

export function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-20 rounded-2xl bg-[var(--color-primary-tint)]/80 border border-[var(--color-line-blue)]/70"
        />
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
    <div className="rounded-2xl border border-[var(--color-line-blue)] bg-[var(--color-primary-tint)]/55 px-6 py-12 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[var(--color-primary)] shadow-sm border border-[var(--color-line-blue)]">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-[var(--color-ink)]">{title}</h3>
      <p className="text-sm text-[var(--color-ink-muted)] mt-1.5 max-w-md mx-auto leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const displayMessage = offline
    ? 'No internet connection. Please check your connection and try again.'
    : message;

  return (
    <div
      className="rounded-2xl border border-red-200 bg-red-50/80 px-6 py-8 text-center"
      role="alert"
    >
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-red-600 border border-red-200">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-red-900">{displayMessage}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 btn-primary px-5 py-2.5 text-xs"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
