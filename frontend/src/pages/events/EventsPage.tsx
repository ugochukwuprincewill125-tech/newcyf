import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import { InteractiveCard, StaggerGroup, StaggerItem } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { eventService } from '../../services/event.service';
import { RESPONSIVE_SIZES } from '../../utils/media';
import type { EventItem } from '../../types';

function eventDateBadge(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { month: 'TBD', day: '--', full: value };
  return {
    month: d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase(),
    day: d.toLocaleDateString(undefined, { day: '2-digit' }),
    full: d.toLocaleDateString(undefined, { dateStyle: 'medium' }),
  };
}

export function EventsPage() {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (tf: 'all' | 'upcoming' | 'past') => {
    setLoading(true);
    setError(null);
    try {
      setEvents(await eventService.list(tf === 'all' ? undefined : tf));
    } catch {
      setError('Unable to load events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
  }, [filter]);

  return (
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-16 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="section-kicker">Calendar &amp; Gatherings</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[var(--color-ink)] mt-2">
              Fellowship Events
            </h1>
            <p className="text-base text-[var(--color-ink-muted)] mt-3 max-w-2xl leading-relaxed">
              Conferences, retreats, worship nights, and family outreaches across CYF AVMCC.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-white border border-[var(--color-line-blue)] p-1 self-start shadow-xs">
            {(['all', 'upcoming', 'past'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-4 py-2 rounded-lg text-xs font-bold capitalize transition-colors whitespace-nowrap ${
                  filter === tab
                    ? 'bg-[var(--color-primary)] text-white shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-primary)]'
                }`}
              >
                {tab} Events
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-18 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => load(filter)} />
          ) : events.length === 0 ? (
            <EmptyState
              title="No Events Found"
              description="There are no events matching this timeframe right now. Try switching to All Events."
              action={
                filter !== 'all' ? (
                  <button type="button" onClick={() => setFilter('all')} className="btn-outline px-5 py-2.5 text-sm">
                    Show All Events
                  </button>
                ) : undefined
              }
            />
          ) : (
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {events.map((ev) => {
                const badge = eventDateBadge(ev.start_at);
                return (
                  <StaggerItem key={ev.id}>
                    <InteractiveCard className="group surface-card h-full overflow-hidden flex flex-col hover:border-[#A8B2FF] transition-colors">
                      <div className="relative aspect-[16/10] bg-[var(--color-primary-tint)] overflow-hidden">
                        <ImageWithFallback
                          src={ev.banner_url}
                          alt={ev.title}
                          widths={[400, 640, 960]}
                          sizes={RESPONSIVE_SIZES.gallery}
                          defaultWidth={640}
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                          fallbackLabel={ev.title}
                        />
                        <div className="absolute top-3.5 left-3.5 rounded-xl bg-white px-3 py-1.5 text-center shadow-md border border-[var(--color-line-blue)] min-w-[54px]">
                          <span className="block text-[10px] font-bold tracking-wider text-[var(--color-primary)]">
                            {badge.month}
                          </span>
                          <span className="block font-display text-lg font-extrabold leading-tight text-[var(--color-ink)] tabular-nums">
                            {badge.day}
                          </span>
                        </div>
                      </div>
                      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                        <div>
                          <div className="text-xs font-bold text-[var(--color-primary)] flex flex-wrap items-center gap-2">
                            <span>{ev.category}</span>
                            {ev.family_name && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[var(--color-ink-muted)]">{ev.family_name}</span>
                              </>
                            )}
                          </div>
                          <h2 className="font-display text-xl font-bold text-[var(--color-ink)] mt-2">
                            {ev.title}
                          </h2>
                          <p className="text-sm text-[var(--color-ink-muted)] mt-2 line-clamp-3 leading-relaxed">
                            {ev.description}
                          </p>
                        </div>
                        <div className="pt-4 border-t border-[var(--color-line)] space-y-3">
                          <div className="text-xs text-[var(--color-ink-muted)] space-y-1.5">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                              <span>{badge.full}</span>
                            </div>
                            {ev.venue && (
                              <div className="flex items-center gap-2">
                                <MapPin className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                                <span className="truncate">{ev.venue}</span>
                              </div>
                            )}
                          </div>
                          <Link
                            to={`/events/${ev.slug}`}
                            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
                          >
                            View details &amp; register
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </div>
                      </div>
                    </InteractiveCard>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          )}
        </div>
      </section>
    </div>
  );
}
