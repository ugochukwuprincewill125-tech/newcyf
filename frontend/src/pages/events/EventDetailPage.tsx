import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Users } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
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
      const res = await eventService.register(slug, user ? undefined : { guest_name: guestName, guest_email: guestEmail });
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
    <PageTransition>
      <section className="pt-28 pb-16 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link to="/events" className="inline-flex items-center gap-2 text-xs font-semibold text-[#123B78] hover:underline mb-6">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Events
          </Link>

          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : event ? (
            <div className="space-y-8">
              <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#E3EAF3]">
                <ImageWithFallback src={event.banner_url} alt={event.title} className="w-full h-full object-cover" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className="lg:col-span-7 space-y-4">
                  <div className="text-xs font-semibold text-[#2456A4] flex items-center gap-2">
                    <span>{event.category}</span>
                    {event.family_name && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{event.family_name}</span>
                      </>
                    )}
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#17243A]">{event.title}</h1>
                  <p className="text-base text-[#526075] leading-relaxed whitespace-pre-line">{event.description}</p>
                  {event.flyer_url && (
                    <a href={event.flyer_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-[#D7E3F3] px-4 py-2 text-sm font-semibold text-[#123B78] hover:bg-[#F5F8FC]">
                      View event flyer
                    </a>
                  )}
                </div>

                <div className="lg:col-span-5">
                  <div className="rounded-xl border border-[#E3EAF3] bg-[#F5F8FC] p-6 space-y-5">
                    <div className="space-y-3 text-sm text-[#17243A]">
                      <div className="flex items-start gap-3">
                        <Calendar className="h-4 w-4 text-[#123B78] mt-0.5 shrink-0" />
                        <div>
                          <p className="font-semibold">Schedule</p>
                          <p className="text-xs text-[#526075]">
                            {new Date(event.start_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <MapPin className="h-4 w-4 text-[#123B78] mt-0.5 shrink-0" />
                        <div>
                          <p className="font-semibold">Venue</p>
                          <p className="text-xs text-[#526075]">{event.venue}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Users className="h-4 w-4 text-[#123B78] mt-0.5 shrink-0" />
                        <div>
                          <p className="font-semibold">Registrations</p>
                          <p className="text-xs text-[#526075] tabular-nums">{event.registration_count} confirmed</p>
                        </div>
                      </div>
                    </div>

                    <form onSubmit={handleRegister} className="pt-4 border-t border-[#E3EAF3] space-y-3">
                      {!user && (
                        <>
                          <input
                            type="text"
                            required
                            placeholder="Your full name"
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            className="w-full rounded-lg border border-[#E3EAF3] bg-white px-3.5 py-2 text-sm"
                          />
                          <input
                            type="email"
                            required
                            placeholder="Your email address"
                            value={guestEmail}
                            onChange={(e) => setGuestEmail(e.target.value)}
                            className="w-full rounded-lg border border-[#E3EAF3] bg-white px-3.5 py-2 text-sm"
                          />
                        </>
                      )}
                      <button
                        type="submit"
                        disabled={registering}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A] disabled:opacity-60 transition-colors"
                      >
                        {registering ? 'Registering...' : user ? 'Confirm My Registration' : 'Register for Event'}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </PageTransition>
  );
}
