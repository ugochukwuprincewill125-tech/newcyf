import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageTransition } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { useSiteImage } from '../../context/SiteImagesContext';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { contentService } from '../../services/content.service';
import type { CurrentChaplain } from '../../types';

export function ChaplainPage() {
  const chaplainPortrait = useSiteImage('chaplain_portrait', '/images/chaplain_portrait_1796881309696.jpg');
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

  return (
    <PageTransition>
      <section className="pt-28 pb-14 bg-[#081D3A] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#EAF1FB]/75">
            Spiritual Oversight
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight mt-2">
            Current Chaplain
          </h1>
          <p className="text-sm text-[#EAF1FB]/80 mt-3 max-w-2xl">
            Pastoral leadership guiding CYF AVMCC in Scripture, prayer, and spiritual maturity.
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : !chaplain ? (
            <EmptyState
              title="No Current Chaplain Assigned"
              description="Administrators can set the active Chaplain profile in the Admin Console."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <div className="aspect-[3/4] rounded-xl overflow-hidden border border-[#E3EAF3] bg-[#F5F8FC]">
                  <ImageWithFallback
                    src={chaplain.portrait_url || chaplainPortrait}
                    alt={chaplain.full_name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <h2 className="font-display text-3xl font-bold text-[#17243A]">{chaplain.full_name}</h2>
                  <p className="text-sm font-semibold text-[#2456A4] mt-1">{chaplain.official_title}</p>
                  {chaplain.tenure_start && (
                    <p className="text-xs text-[#526075] mt-1">
                      In office since {new Date(chaplain.tenure_start).toLocaleDateString(undefined, { dateStyle: 'long' })}
                    </p>
                  )}
                </div>
                <div className="border-t border-[#E3EAF3] pt-6 space-y-4">
                  <p className="text-lg font-medium text-[#17243A] leading-relaxed">{chaplain.introduction}</p>
                  <p className="text-base text-[#526075] leading-relaxed whitespace-pre-line">{chaplain.biography}</p>
                </div>
                <div className="pt-4">
                  <Link
                    to="/leadership"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#123B78] hover:text-[#2456A4]"
                  >
                    Browse Historical Leadership & Past Chaplains
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
