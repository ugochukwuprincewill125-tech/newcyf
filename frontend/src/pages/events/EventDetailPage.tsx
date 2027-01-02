import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Users } from 'lucide-react';
import { EditorialReveal } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { eventService } from '../../services/event.service';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { EventItem } from '../../types';

export function EventDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [registering, setRegistering] = useState(false);

  const load = async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      setEvent(await eventService.detail(slug));
    } catch {
      setError('Unable to load event details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [slug]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setRegistering(true);
    try {
      const res = await eventService.register(
        slug,
        user ? undefined : { guest_name: guestName, guest_email: guestEmail }
      );
      showToast(res.detail, 'success');
      setGuestName('');
      setGuestEmail('');
      await load();
    } catch (err) {
      showToast(extractApiError(err), 'error');
    } finally {
      setRegistering(false);
    }
  };

  return (
    <section className="py-12 sm:py-16 bg-white text-[var(--color-ink)]">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-xs font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Events
        </Link>

        {loading ? (
          <LoadingSkeleton rows={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : event ? (
          <EditorialReveal className="space-y-8">
            <div className="aspect-[16/9] rounded-3xl overflow-hidden border border-[var(--color-line)] bg-[var(--color-primary-tint)] shadow-[0_20px_50px_-24px_rgba(0,18,216,0.2)]">
              <ImageWithFallback
                src={event.banner_url}
                alt={event.title}
                widths={[640, 1024, 1400]}
                sizes="(max-width: 1023px) 100vw, 1024px"
                defaultWidth={1200}
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-bold text-[var(--color-primary)] flex items-center gap-2">
                  <span>{event.category}</span>
                  {event.family_name && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[var(--color-ink-muted)]">{event.family_name}</span>
                    </>
                  )}
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)]">
                  {event.title}
                </h1>
                <p className="text-base text-[var(--color-ink-muted)] leading-relaxed whitespace-pre-line">
                  {event.description}
                </p>
                {event.flyer_url && (
                  <a
                    href={event.flyer_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-outline px-5 py-2.5 text-sm inline-flex"
                  >
                    View event flyer
                  </a>
                )}
              </div>

              <div className="lg:col-span-5">
                <div className="surface-card-soft p-6 sm:p-7 space-y-5">
                  <div className="space-y-3.5 text-sm text-[var(--color-ink)]">
                    <div className="flex items-start gap-3">
                      <Calendar className="h-4 w-4 text-[var(--color-primary)] mt-1 shrink-0" />
                      <div>
                        <p className="font-bold">Schedule</p>
                        <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                          {new Date(event.start_at).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin className="h-4 w-4 text-[var(--color-primary)] mt-1 shrink-0" />
                      <div>
                        <p className="font-bold">Venue</p>
                        <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">{event.venue}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Users className="h-4 w-4 text-[var(--color-primary)] mt-1 shrink-0" />
                      <div>
                        <p className="font-bold">Registrations</p>
                        <p className="text-xs text-[var(--color-ink-muted)] mt-0.5 tabular-nums">
                          {event.registration_count} confirmed
                        </p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleRegister} className="pt-4 border-t border-[var(--color-line-blue)] space-y-3">
                    {!user && (
                      <>
                        <input
                          type="text"
                          required
                          placeholder="Your full name"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          className="w-full rounded-xl border border-[var(--color-line)] bg-white px-4 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                        />
                        <input
                          type="email"
                          required
                          placeholder="Your email address"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          className="w-full rounded-xl border border-[var(--color-line)] bg-white px-4 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
                        />
                      </>
                    )}
                    <button
                      type="submit"
                      disabled={registering}
                      className="btn-primary w-full py-3 disabled:opacity-60"
                    >
                      {registering
                        ? 'Registering...'
                        : user
                        ? 'Confirm My Registration'
                        : 'Register for Event'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </EditorialReveal>
        ) : null}
      </div>
    </section>
  );
}
