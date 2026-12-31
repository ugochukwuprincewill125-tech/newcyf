import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Circle } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { useToast } from '../../context/ToastContext';
import { contentService } from '../../services/content.service';
import { extractApiError } from '../../services/api';
import type { BibleReadingPlan, DailyMannaItem, PrayerPointItem } from '../../types';
import { resolveImageUrl } from '../../utils/media';

export function SpiritualGrowthPage() {
  const { showToast } = useToast();
  const [manna, setManna] = useState<DailyMannaItem[]>([]);
  const [plans, setPlans] = useState<BibleReadingPlan[]>([]);
  const [prayerPoints, setPrayerPoints] = useState<PrayerPointItem[]>([]);
  const [selectedManna, setSelectedManna] = useState<DailyMannaItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [mList, pList, ppRes] = await Promise.all([
        contentService.listDailyManna(),
        contentService.listReadingPlans(),
        contentService.listPrayerPoints().catch(() => [] as PrayerPointItem[]),
      ]);
      setManna(mList);
      setSelectedManna(mList[0] || null);
      setPlans(pList);
      setPrayerPoints(ppRes);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load Daily Manna and reading plans.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleDay = async (dayId: number) => {
    try {
      const res = await contentService.toggleReadingDay(dayId);
      setPlans((prev) =>
        prev.map((plan) => ({
          ...plan,
          days: plan.days.map((d) => (d.id === dayId ? { ...d, is_completed: res.completed } : d)),
        }))
      );
      showToast(res.completed ? 'Day marked complete.' : 'Day marked unread.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Could not update reading progress.'), 'error');
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <PageTransition>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B102E] tracking-tight">Daily Manna & Bible Reading</h1>
          <p className="text-sm text-slate-600 mt-1">
            Daily devotionals, Scripture reflection, prayer points, and your personal Bible reading progress.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Daily Manna */}
          <div className="lg:col-span-7 space-y-5">
            {selectedManna && (
              <article className="rounded-2xl border border-[#E2E5F2] bg-white p-6 sm:p-8 space-y-4 shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-[#0012D8] inline-flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4" />
                    Daily Manna · {selectedManna.scripture_reference}
                  </span>
                  <span className="font-mono tabular-nums">{selectedManna.devotional_date}</span>
                </div>
                {selectedManna.image_url && (
                  <img src={resolveImageUrl(selectedManna.image_url)} alt="" className="w-full max-h-64 rounded-xl object-cover" />
                )}
                <h2 className="font-display text-2xl font-bold text-[#0B102E]">{selectedManna.title}</h2>
                <blockquote className="rounded-xl border border-[#D7DCFF] bg-[var(--family-soft,#ECEEFF)] p-4 text-sm italic text-[var(--family-muted,#0012D8)]">
                  “{selectedManna.scripture_text}”
                </blockquote>
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Reflection</h3>
                  <p className="text-sm text-[#0B102E] leading-relaxed whitespace-pre-line">{selectedManna.reflection}</p>
                </div>
                <div className="pt-3 border-t border-[#E2E5F2] space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Prayer Points</h3>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{selectedManna.prayer_points}</p>
                </div>
              </article>
            )}

            {prayerPoints.length > 0 && (
              <section className="rounded-xl border border-[#E3EAF3] bg-white p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#17243A]">Prayer focus</h2>
                <ul className="space-y-4">
                  {prayerPoints.slice(0, 5).map((point) => (
                    <li key={point.id} className="border-l-4 border-[var(--family-primary,#0012D8)] pl-4">
                      <p className="font-semibold text-[#0B102E]">{point.title}</p>
                      {point.bible_reference && <p className="text-xs font-semibold text-[#0012D8]">{point.bible_reference}</p>}
                      <p className="mt-1 text-sm text-[#526075] whitespace-pre-line">{point.description}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {manna.length > 1 && (
              <div className="rounded-xl border border-[#E3EAF3] bg-white p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#17243A]">Previous Devotionals</h3>
                <div className="divide-y divide-[#E3EAF3]">
                  {manna.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedManna(item)}
                      className={`w-full text-left py-2.5 flex items-center justify-between text-sm hover:text-[var(--family-muted,#0012D8)] ${
                        selectedManna?.id === item.id ? 'font-bold text-[var(--family-muted,#0012D8)]' : 'text-slate-600'
                      }`}
                    >
                      <span>{item.title} · {item.scripture_reference}</span>
                      <span className="font-mono text-xs tabular-nums">{item.devotional_date}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Bible Reading Plans */}
          <div className="lg:col-span-5 space-y-6">
            {plans.map((plan) => {
              const completed = plan.days.filter((d) => d.is_completed).length;
              const pct = plan.days.length ? Math.round((completed / plan.days.length) * 100) : 0;
              return (
                <div key={plan.id} className="rounded-2xl border border-[#E2E5F2] bg-white p-6 space-y-4 shadow-[0_6px_20px_-14px_rgba(11,16,46,0.12)]">
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-[#0012D8]">Reading Plan</span>
                      <span className="font-mono tabular-nums font-bold text-[var(--family-muted,#0012D8)]">{completed}/{plan.days.length} ({pct}%)</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#0B102E] mt-1">{plan.title}</h2>
                    <p className="text-xs text-slate-600 mt-1">{plan.description}</p>
                    <div className="w-full h-2 rounded-full bg-[var(--family-soft,#ECEEFF)] mt-3 overflow-hidden">
                      <div className="h-full bg-[#0012D8] rounded-full transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="divide-y divide-[#E3EAF3]">
                    {plan.days.map((day) => (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => toggleDay(day.id)}
                        className="w-full py-3 flex items-start gap-3 text-left hover:bg-[var(--family-soft,#F5F8FC)] px-2 rounded-lg transition-colors"
                      >
                        {day.is_completed ? (
                          <CheckCircle2 className="h-5 w-5 text-[var(--family-muted,#0012D8)] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-5 w-5 text-[#CBD5E1] shrink-0 mt-0.5" />
                        )}
                        <div>
                          <p className={`text-sm font-semibold ${day.is_completed ? 'line-through text-[#526075]' : 'text-[#17243A]'}`}>
                            Day {day.day_number}: {day.passage}
                          </p>
                          <p className="text-xs text-[#526075] mt-0.5">{day.focus_note}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}

