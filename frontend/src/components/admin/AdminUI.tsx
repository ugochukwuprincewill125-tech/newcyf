import React from 'react';

export const adminInputClass =
  'w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B102E] placeholder:text-slate-400 focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15 transition-colors';

export function AdminPageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
      <div>
        <p className="section-kicker">Admin Console</p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] tracking-tight mt-0.5">{title}</h1>
        {description && <p className="text-sm text-slate-600 mt-1">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function AdminTable({
  columns,
  children,
  empty,
  minWidth = '900px',
}: {
  columns: string[];
  children: React.ReactNode;
  empty?: string;
  minWidth?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#E2E5F2] bg-white overflow-hidden shadow-[0_8px_24px_-16px_rgba(11,16,46,0.12)]">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm" style={{ minWidth }}>
          <thead className="bg-[#F6F7FF] text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-[#E2E5F2]">
            <tr>
              {columns.map((column) => (
                <th key={column} className="py-3.5 px-4">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEEF8]">{children}</tbody>
        </table>
      </div>
      {empty && <p className="border-t border-[#E2E5F2] px-4 py-8 text-center text-sm text-slate-500">{empty}</p>}
    </div>
  );
}

export function AdminField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-[#0B102E]">{label}</span>
      {children}
    </label>
  );
}

export function AdminFormActions({
  onCancel,
  busy,
  label = 'Save',
}: {
  onCancel: () => void;
  busy: boolean;
  label?: string;
}) {
  return (
    <div className="flex justify-end gap-2.5 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0B102E] hover:bg-[#F6F7FF] transition-colors"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-[#0012D8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0106B7] disabled:opacity-60 transition-colors"
      >
        {busy ? 'Saving…' : label}
      </button>
    </div>
  );
}
