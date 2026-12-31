import React, { useEffect, useState } from 'react';
import { Cake, Heart } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';

interface CelebrationItem {
  member_name: string;
  family_name: string | null;
  month: number;
  day: number;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function CelebrationsPage() {
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [birthdays, setBirthdays] = useState<CelebrationItem[]>([]);
  const [anniversaries, setAnniversaries] = useState<CelebrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (m: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await contentService.getCelebrations(m);
      setBirthdays(res.birthdays);
      setAnniversaries(res.anniversaries);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load celebrations calendar.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(month);
  }, [month]);

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] tracking-tight">Birthdays & Wedding Anniversaries</h1>
            <p className="text-sm text-slate-600 mt-1">
              Celebrating fellowship milestones while honoring member date-privacy preferences.
            </p>
          </div>
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            aria-label="Select celebration month"
            className="rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0B102E] focus:border-[#0012D8] focus:outline-none focus:ring-2 focus:ring-[#0012D8]/15"
          >
            {MONTHS.map((label, idx) => (
              <option key={label} value={idx + 1}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => load(month)} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#E2E5F2] bg-white p-6 space-y-4 shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
              <div className="flex items-center gap-2 text-[var(--family-muted,#0012D8)]">
                <Cake className="h-5 w-5" />
                <h2 className="font-display text-lg font-bold text-[#17243A]">Birthdays in {MONTHS[month - 1]}</h2>
              </div>
              {birthdays.length === 0 ? (
                <EmptyState
                  title="No Public Birthdays This Month"
                  description="Members can opt in to share their birthday month and day from My Profile."
                />
              ) : (
                <div className="divide-y divide-[#E3EAF3]">
                  {birthdays.map((b, i) => (
                    <div key={i} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-[#17243A]">{b.member_name}</p>
                        <p className="text-xs text-[#526075]">{b.family_name || 'CYF Member'}</p>
                      </div>
                      <span className="font-mono text-xs font-bold text-[var(--family-muted,#0012D8)] tabular-nums">
                        {MONTHS[b.month - 1]} {b.day}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E2E5F2] bg-white p-6 space-y-4 shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
              <div className="flex items-center gap-2 text-[var(--family-muted,#0012D8)]">
                <Heart className="h-5 w-5" />
                <h2 className="font-display text-lg font-bold text-[#17243A]">Wedding Anniversaries in {MONTHS[month - 1]}</h2>
              </div>
              {anniversaries.length === 0 ? (
                <EmptyState
                  title="No Public Anniversaries This Month"
                  description="Members can opt in to share their anniversary from My Profile."
                />
              ) : (
                <div className="divide-y divide-[#E3EAF3]">
                  {anniversaries.map((a, i) => (
                    <div key={i} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm text-[#17243A]">{a.member_name}</p>
                        <p className="text-xs text-[#526075]">{a.family_name || 'CYF Member'}</p>
                      </div>
                      <span className="font-mono text-xs font-bold text-[var(--family-muted,#0012D8)] tabular-nums">
                        {MONTHS[a.month - 1]} {a.day}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}

