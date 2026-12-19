import React from 'react';

export const adminInputClass = 'w-full rounded-lg border border-[#D7E3F3] bg-white px-3 py-2 text-sm text-[#17243A]';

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
        <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#2456A4]">Admin</p>
        <h1 className="font-display text-2xl font-extrabold text-[#17243A]">{title}</h1>
        {description && <p className="text-sm text-[#526075] mt-1">{description}</p>}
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
    <div className="rounded-xl border border-[#E3EAF3] bg-white overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm" style={{ minWidth }}>
          <thead className="bg-[#F5F8FC] text-[11px] uppercase text-[#526075] border-b border-[#E3EAF3]">
            <tr>
              {columns.map((column) => (
                <th key={column} className="py-3 px-4">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF3F8]">{children}</tbody>
        </table>
      </div>
      {empty && <p className="border-t border-[#E3EAF3] px-4 py-6 text-center text-sm text-[#526075]">{empty}</p>}
    </div>
  );
}

export function AdminField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-[#526075]">{label}</span>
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
    <div className="flex justify-end gap-2 pt-2">
      <button type="button" onClick={onCancel} className="rounded-lg border border-[#D7E3F3] px-4 py-2 text-sm font-semibold text-[#17243A]">
        Cancel
      </button>
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-[#123B78] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0D2F5F] disabled:opacity-60"
      >
        {busy ? 'Saving…' : label}
      </button>
    </div>
  );
}
