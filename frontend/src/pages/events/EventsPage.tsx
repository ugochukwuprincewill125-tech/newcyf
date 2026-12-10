import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, ArrowRight } from 'lucide-react';
import { InteractiveCard, PageTransition } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { eventService } from '../../services/event.service';
import type { EventItem } from '../../types';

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
    <PageTransition>
      <section className="pt-28 pb-12 bg-[#F5F8FC] border-b border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">Calendar & Gatherings</p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#17243A] mt-2">
              Fellowship Events
            </h1>
            <p className="text-base text-[#526075] mt-3 max-w-2xl">
              Conferences, retreats, worship nights, and family outreaches across CYF AVMCC.
            </p>
          </div>
          <div className="inline-flex rounded-lg bg-white border border-[#E3EAF3] p-1 self-start">
            {(['all', 'upcoming', 'past'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-4 py-2 rounded-md text-xs font-semibold capitalize transition-colors ${
                  filter === tab ? 'bg-[#123B78] text-white' : 'text-[#526075] hover:text-[#123B78]'
                }`}
              >
                {tab} Events
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => load(filter)} />
          ) : events.length === 0 ? (
            <EmptyState title="No Events Found" description="There are no events matching this timeframe right now." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {events.map((ev) => (
                <InteractiveCard
                  key={ev.id}
                  className="rounded-xl border border-[#E3EAF3] bg-white overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-[#EAF1FB] overflow-hidden">
                    <ImageWithFallback src={ev.banner_url} alt={ev.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="text-xs font-semibold text-[#2456A4] flex items-center gap-2">
                        <span>{ev.category}</span>
                        {ev.family_name && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{ev.family_name}</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-bold text-[#17243A] mt-2">{ev.title}</h2>
                      <p className="text-sm text-[#526075] mt-2 line-clamp-3">{ev.description}</p>
                    </div>
                    <div className="pt-4 border-t border-[#E3EAF3] space-y-3">
                      <div className="text-xs text-[#526075] space-y-1">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-[#123B78]" />
                          <span>{new Date(ev.start_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-[#123B78]" />
                          <span>{ev.venue}</span>
                        </div>
                      </div>
                      <Link
                        to={`/events/${ev.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#123B78] hover:text-[#2456A4]"
                      >
                        View Details & Register
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </InteractiveCard>
              ))}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
