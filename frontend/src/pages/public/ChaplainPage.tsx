import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EditorialReveal } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { RESPONSIVE_SIZES } from '../../utils/media';
import { useSiteImages } from '../../context/SiteImagesContext';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { contentService } from '../../services/content.service';
import type { CurrentChaplain } from '../../types';

export function ChaplainPage() {
  const { rawImageFor } = useSiteImages();
  const chaplainPortrait = rawImageFor('chaplain_portrait');
  const [chaplain, setChaplain] = useState<CurrentChaplain | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setChaplain(await contentService.getCurrentChaplain());
    } catch {
      setError('Unable to load Current Chaplain profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const title = chaplain?.official_title?.trim();
  const intro = chaplain?.introduction?.trim();
  const bio = chaplain?.biography?.trim();

  return (
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-18 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="section-kicker">Spiritual Oversight</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--color-ink)] mt-2">
            Current Chaplain
          </h1>
          <p className="text-base text-[var(--color-ink-muted)] mt-3 max-w-2xl leading-relaxed">
            Pastoral leadership guiding CYF AVMCC in Scripture, prayer, and spiritual maturity.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : !chaplain ? (
            <EmptyState
              title="No Current Chaplain Assigned"
              description="Administrators can set the active Chaplain profile in the Admin Console."
              action={
                <Link to="/leadership" className="btn-outline px-5 py-2.5 text-sm">
                  View Leadership Archive
                </Link>
              }
            />
          ) : (
            <EditorialReveal className="surface-card p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5">
                <div className="aspect-[4/5] max-w-md mx-auto lg:mx-0 rounded-2xl overflow-hidden border border-[var(--color-line-blue)] bg-[var(--color-primary-tint)] shadow-sm">
                  <ImageWithFallback
                    src={chaplainPortrait || chaplain.portrait_url}
                    alt={chaplain.full_name}
                    className="w-full h-full object-cover object-top"
                    widths={[384, 640, 768]}
                    sizes={RESPONSIVE_SIZES.chaplain}
                    defaultWidth={640}
                    loading="eager"
                    fetchPriority="high"
                  />
                </div>
              </div>
              <div className="lg:col-span-7 space-y-5">
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)]">
                    {chaplain.full_name}
                  </h2>
                  {title && (
                    <p className="text-sm font-bold text-[var(--color-primary)] mt-1.5">{title}</p>
                  )}
                  {chaplain.tenure_start && (
                    <p className="text-xs font-medium text-[var(--color-ink-subtle)] mt-1">
                      In office since{' '}
                      {new Date(chaplain.tenure_start).toLocaleDateString(undefined, { dateStyle: 'long' })}
                    </p>
                  )}
                </div>
                {(intro || bio) && (
                  <div className="border-t border-[var(--color-line)] pt-5 space-y-4">
                    {intro && (
                      <p className="text-lg font-semibold text-[var(--color-ink)] leading-relaxed">{intro}</p>
                    )}
                    {bio && (
                      <p className="text-base text-[var(--color-ink-muted)] leading-relaxed whitespace-pre-line">
                        {bio}
                      </p>
                    )}
                  </div>
                )}
                <div className="pt-4">
                  <Link to="/leadership" className="btn-outline px-5 py-2.5 text-sm">
                    Browse Historical Leadership &amp; Past Chaplains
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </EditorialReveal>
          )}
        </div>
      </section>
    </div>
  );
}
