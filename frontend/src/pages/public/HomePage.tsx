import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import {
  AnimatedCounter,
  EASE_EDITORIAL,
  EditorialReveal,
  InteractiveCard,
  StaggerGroup,
  StaggerItem,
} from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { CyfLogo } from '../../components/common/CyfLogo';
import { familySlotKey, resolveFamilyImage, resolveImageUrl } from '../../utils/media';
import { useSiteImages } from '../../context/SiteImagesContext';
import { getFamilyPresetBySlug } from '../../theme/familyTheme';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/StateViews';
import { familyService } from '../../services/family.service';
import { eventService } from '../../services/event.service';
import { contentService } from '../../services/content.service';
import type {
  AnnouncementItem,
  CurrentChaplain,
  EventItem,
  Family,
  HistoricalLeader,
  MediaAlbum,
} from '../../types';

function parseEventDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return { month: 'TBD', day: '--', full: value };
  }
  return {
    month: d.toLocaleDateString(undefined, { month: 'short' }).toUpperCase(),
    day: d.toLocaleDateString(undefined, { day: '2-digit' }),
    full: d.toLocaleDateString(undefined, { dateStyle: 'long' }),
    medium: d.toLocaleDateString(undefined, { dateStyle: 'medium' }),
  };
}

export function HomePage() {
  const { imageFor } = useSiteImages();
  const reduced = useReducedMotion();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [families, setFamilies] = useState<Family[]>([]);
  const [chaplain, setChaplain] = useState<CurrentChaplain | null>(null);
  const [leaders, setLeaders] = useState<HistoricalLeader[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [albums, setAlbums] = useState<MediaAlbum[]>([]);
  const [heroSlide, setHeroSlide] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [famRes, chapRes, evRes, annRes, galRes, leadRes] = await Promise.allSettled([
        familyService.list(),
        contentService.getCurrentChaplain(),
        eventService.list('upcoming'),
        eventService.listAnnouncements(),
        contentService.listGalleryAlbums(),
        contentService.listLeadershipArchive(undefined, true),
      ]);
      const failed: string[] = [];
      if (famRes.status === 'fulfilled') setFamilies(famRes.value);
      else failed.push('families');
      if (chapRes.status === 'fulfilled') setChaplain(chapRes.value);
      else failed.push('the Chaplain');
      if (evRes.status === 'fulfilled') setEvents(evRes.value);
      else failed.push('events');
      if (annRes.status === 'fulfilled') setAnnouncements(annRes.value);
      else failed.push('announcements');
      if (galRes.status === 'fulfilled') setAlbums(galRes.value);
      else failed.push('the gallery');
      if (leadRes.status === 'fulfilled') setLeaders(leadRes.value);
      else failed.push('leaders');
      if (failed.length) {
        setError(`Some sections could not load (${failed.join(', ')}). The rest of the page is shown.`);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const galleryPhotos = useMemo(
    () =>
      albums
        .flatMap((a) =>
          a.items
            .filter((item) => Boolean(resolveImageUrl(item.url)))
            .map((item) => ({ ...item, albumTitle: a.title }))
        )
        .slice(0, 9),
    [albums]
  );

  // Build hero photo showcase strictly from admin-uploaded images (no hardcoded/AI fallbacks).
  const heroPrimarySrc = imageFor('landing_hero');
  const heroAboutSrc = imageFor('landing_about');
  const heroMediaSlides = useMemo(() => {
    const candidates = [
      heroPrimarySrc ? { src: heroPrimarySrc, alt: 'Christian Youth Fellowship AVMCC worship gathering' } : null,
      heroAboutSrc ? { src: heroAboutSrc, alt: 'CYF AVMCC youth fellowship group' } : null,
      ...galleryPhotos.slice(0, 3).map((p) => ({
        src: resolveImageUrl(p.url),
        alt: p.caption || p.albumTitle || 'CYF AVMCC fellowship moment',
      })),
    ].filter((item): item is { src: string; alt: string } => Boolean(item && item.src));

    const seen = new Set<string>();
    return candidates.filter((item) => {
      if (seen.has(item.src)) return false;
      seen.add(item.src);
      return true;
    });
  }, [heroPrimarySrc, heroAboutSrc, galleryPhotos]);

  useEffect(() => {
    if (reduced || heroMediaSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroSlide((prev) => (prev + 1) % heroMediaSlides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [reduced, heroMediaSlides.length]);

  useEffect(() => {
    if (heroSlide >= heroMediaSlides.length) setHeroSlide(0);
  }, [heroSlide, heroMediaSlides.length]);

  // Lightbox keyboard navigation
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % galleryPhotos.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) =>
          i === null ? null : (i - 1 + galleryPhotos.length) % galleryPhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, galleryPhotos.length]);

  const totalMembers = families.reduce((sum, fam) => sum + (Number(fam.member_count) || 0), 0);
  const totalGalleryCount = albums.reduce((sum, alb) => sum + alb.items.length, 0);
  const featuredEvent = events.find((e) => Boolean(e.is_featured)) || events[0];
  const secondaryEvents = events.filter((e) => e.id !== featuredEvent?.id).slice(0, 3);
  const collageSecondary = heroMediaSlides.slice(1, 3);
  const activeHeroSlide = heroMediaSlides[heroSlide] || heroMediaSlides[0] || null;
  const activeLightboxPhoto = lightboxIndex !== null ? galleryPhotos[lightboxIndex] : null;

  const stats = [
    families.length > 0 ? { label: 'Fellowship Families', value: families.length, suffix: '' } : null,
    totalMembers > 0 ? { label: 'Active Members', value: totalMembers, suffix: '' } : null,
    events.length > 0 ? { label: 'Upcoming Gatherings', value: events.length, suffix: '' } : null,
    totalGalleryCount > 0 ? { label: 'Captured Memories', value: totalGalleryCount, suffix: '' } : null,
  ].filter((item): item is { label: string; value: number; suffix: string } => Boolean(item));

  const aboutHighlights = [
    {
      icon: Users,
      title: 'Four United Families',
      text: 'Agape, Lord\u2019s Favour, Triumphant, and Faith welcome every member into close-knit community.',
      href: '/families',
      cta: 'Meet the families',
    },
    {
      icon: Calendar,
      title: 'Weekly Gatherings',
      text: 'Consistent worship, Scripture teaching, prayer meetings, and youth conferences all year round.',
      href: '/events',
      cta: 'See upcoming events',
    },
    {
      icon: HeartHandshake,
      title: 'Purposeful Service',
      text: 'Growing together as disciples who serve our church, care for one another, and impact our city.',
      href: '/about',
      cta: 'Our vision',
    },
  ];

  const chaplainTitle = chaplain?.official_title?.trim();
  const chaplainIntro = chaplain?.introduction?.trim();
  const chaplainBio = chaplain?.biography?.trim();
  const chaplainPortrait = imageFor('chaplain_portrait') || chaplain?.portrait_url || '';

  return (
    <div className="bg-white text-[var(--color-ink)]">
      {/* HERO SECTION: Bright blue-and-white split layout with admin-uploaded photo collage / crossfade */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#ECEEFF] via-[#F6F7FF] to-white border-b border-[var(--color-line-blue)]/70">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#0012D8]/8 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 -left-24 h-72 w-72 rounded-full bg-[#0012D8]/6 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <StaggerGroup inView={false} stagger={0.07} className="lg:col-span-6 space-y-6">
              <StaggerItem>
                <p className="text-sm font-bold text-[var(--color-primary)] tracking-wide">
                  God is working. In us, with us and through us.
                </p>
              </StaggerItem>

              <StaggerItem>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-[var(--color-ink)]">
                  Where young believers grow together in Christ.
                </h1>
              </StaggerItem>

              <StaggerItem>
                <p className="text-base sm:text-lg text-[var(--color-ink-muted)] leading-relaxed max-w-xl">
                  Christian Youth Fellowship, AVMCC is a warm, vibrant community built on Scripture, worship, four united families, and joyful service.
                </p>
              </StaggerItem>

              <StaggerItem>
                <div className="pt-2 flex flex-wrap items-center gap-3.5">
                  <Link to="/register" className="btn-primary px-7 py-3.5 text-sm sm:text-[15px]">
                    Join CYF
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link to="/about" className="btn-outline px-7 py-3.5 text-sm sm:text-[15px]">
                    Discover CYF
                  </Link>
                </div>
              </StaggerItem>

              {stats.length > 0 && (
                <StaggerItem>
                  <div className="pt-6 border-t border-[var(--color-line-blue)] grid grid-cols-2 sm:grid-cols-4 gap-6">
                    {stats.map((stat) => (
                      <div key={stat.label}>
                        <div className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--color-primary)]">
                          <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                        </div>
                        <p className="text-xs font-medium text-[var(--color-ink-muted)] mt-1">
                          {stat.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </StaggerItem>
              )}
            </StaggerGroup>

            {/* Right: Collage / Slow crossfade strictly from admin-uploaded images */}
            <div className="lg:col-span-6">
              {activeHeroSlide ? (
                <div className="space-y-4">
                  <div className="relative aspect-[4/3] rounded-3xl overflow-hidden bg-[var(--color-primary-tint)] border border-[var(--color-line-blue)] shadow-[0_24px_60px_-24px_rgba(10,92,255,0.28)]">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeHeroSlide.src}
                        initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0 }}
                        transition={{ duration: reduced ? 0 : 0.6, ease: EASE_EDITORIAL }}
                        className="absolute inset-0"
                      >
                        <ImageWithFallback
                          src={activeHeroSlide.src}
                          alt={activeHeroSlide.alt}
                          className="w-full h-full object-cover object-top"
                          loading={heroSlide === 0 ? 'eager' : 'lazy'}
                          fetchPriority={heroSlide === 0 ? 'high' : 'auto'}
                          emptyVariant="blank"
                        />
                      </motion.div>
                    </AnimatePresence>

                    {heroMediaSlides.length > 1 && (
                      <div className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-sm px-2.5 py-1.5 shadow-sm">
                        {heroMediaSlides.map((slide, idx) => (
                          <button
                            key={slide.src}
                            type="button"
                            onClick={() => setHeroSlide(idx)}
                            aria-label={`Show fellowship photo ${idx + 1}`}
                            className={`h-2 rounded-full transition-all duration-300 ${
                              idx === heroSlide
                                ? 'w-6 bg-[var(--color-primary)]'
                                : 'w-2 bg-[var(--color-ink)]/25 hover:bg-[var(--color-primary)]/50'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {collageSecondary.length > 0 && (
                    <div className="grid grid-cols-2 gap-4">
                      {collageSecondary.map((item) => (
                        <div
                          key={item.src}
                          className="aspect-[16/10] rounded-2xl overflow-hidden bg-[var(--color-primary-tint)] border border-[var(--color-line-blue)] shadow-sm"
                        >
                          <ImageWithFallback
                            src={item.src}
                            alt={item.alt}
                            className="w-full h-full object-cover object-top hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduced ? 0 : 0.45, ease: EASE_EDITORIAL }}
                  className="rounded-3xl bg-gradient-to-br from-[#020284] via-[#0106B7] to-[#0012D8] text-white p-8 sm:p-10 shadow-[0_24px_60px_-24px_rgba(0,18,216,0.5)] space-y-6"
                >
                  <CyfLogo size={68} ringed />
                  <div className="space-y-2.5">
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight text-white">
                      A home for faith, friendship, and purpose.
                    </h2>
                    <p className="text-sm sm:text-base text-white/85 leading-relaxed">
                      Join our youth fellowship families, attend weekly worship, and explore upcoming gatherings across AVMCC.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <Link
                      to="/families"
                      className="rounded-2xl bg-white/14 hover:bg-white/22 transition-colors px-4 py-3.5 text-sm font-semibold text-white"
                    >
                      Four Families
                    </Link>
                    <Link
                      to="/events"
                      className="rounded-2xl bg-white/14 hover:bg-white/22 transition-colors px-4 py-3.5 text-sm font-semibold text-white"
                    >
                      Upcoming Events
                    </Link>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10">
          <ErrorState message={error} onRetry={loadData} />
        </div>
      )}

      {/* ABOUT SECTION */}
      <section className="py-20 sm:py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-[var(--color-line)] bg-[var(--color-primary-tint)] shadow-[0_18px_44px_-24px_rgba(10,92,255,0.22)]">
                <ImageWithFallback
                  src={imageFor('landing_about')}
                  alt="CYF AVMCC youth fellowship gathering"
                  className="w-full h-full object-cover object-top"
                  fallbackLabel="Upload an About photo from the Admin Dashboard"
                />
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <p className="section-kicker">About CYF AVMCC</p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)] leading-tight">
                A generation anchored in faith, fellowship, and service.
              </h2>
              <p className="text-base text-[var(--color-ink-muted)] leading-relaxed">
                Every Sunday and midweek gathering brings young people together across four close-knit families to study the Word, pray earnestly, build lifelong friendships, and serve our church and city.
              </p>
              <div className="pt-1">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] transition-colors"
                >
                  Learn more about our vision
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </EditorialReveal>

          <StaggerGroup className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6">
            {aboutHighlights.map((item) => {
              const Icon = item.icon;
              return (
                <StaggerItem key={item.title}>
                  <Link
                    to={item.href}
                    className="group surface-card-interactive block h-full p-6 sm:p-7"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-primary-tint)] text-[var(--color-primary)] transition-colors group-hover:bg-[var(--color-primary)] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-[var(--color-ink)] mt-5">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed mt-2">
                      {item.text}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-primary)]">
                      {item.cta}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerGroup>
        </div>
      </section>

      {/* CHAPLAIN SECTION: Light design, face-safe portrait, hides empty fields */}
      <section className="py-20 sm:py-24 bg-[var(--color-primary-tint)]/75 border-y border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : chaplain ? (
            <EditorialReveal className="surface-card p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-5">
                <div className="aspect-[4/5] max-w-sm mx-auto lg:mx-0 rounded-2xl overflow-hidden border border-[var(--color-line-blue)] bg-[var(--color-primary-tint)] shadow-sm">
                  <ImageWithFallback
                    src={chaplainPortrait}
                    alt={chaplain.full_name}
                    className="w-full h-full object-cover object-top"
                    fallbackLabel="Chaplain portrait not uploaded yet"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <p className="section-kicker">Current Chaplaincy</p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)]">
                  {chaplain.full_name}
                </h2>
                {chaplainTitle && (
                  <p className="text-sm font-semibold text-[var(--color-primary)]">{chaplainTitle}</p>
                )}
                {chaplainIntro && (
                  <p className="text-base sm:text-lg text-[var(--color-ink)] leading-relaxed font-medium">
                    {chaplainIntro}
                  </p>
                )}
                {chaplainBio && (
                  <p className="text-sm sm:text-base text-[var(--color-ink-muted)] leading-relaxed max-w-2xl">
                    {chaplainBio}
                  </p>
                )}
                <div className="pt-4 flex flex-wrap items-center gap-4">
                  <Link to="/chaplain" className="btn-primary px-6 py-3">
                    Read Chaplain Profile
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/leadership"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    Leadership Archive
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </EditorialReveal>
          ) : (
            <EmptyState
              title="Chaplain profile coming soon"
              description="Current chaplaincy details will appear here as soon as they are updated by the fellowship office."
              action={
                <Link to="/leadership" className="btn-outline px-5 py-2.5 text-sm">
                  View Leadership Archive
                </Link>
              }
            />
          )}
        </div>
      </section>

      {/* CURRENT LEADERS (managed in Admin > Leadership) */}
      {leaders.length > 0 && (
        <section className="py-18 sm:py-22 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <EditorialReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="section-kicker">Our Leadership</p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)] mt-2">
                  Current Leaders
                </h2>
              </div>
              <Link
                to="/leadership"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
              >
                Full archive
                <ArrowRight className="h-4 w-4" />
              </Link>
            </EditorialReveal>
            <StaggerGroup className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
              {leaders.map((leader) => (
                <StaggerItem key={leader.id}>
                  <div className="surface-card h-full p-5 text-center transition-all duration-200 hover:-translate-y-1 hover:border-[#BFD3FF]">
                    <div className="mx-auto h-24 w-24 overflow-hidden rounded-full border-2 border-[var(--color-line-blue)] bg-[var(--color-primary-tint)]">
                      {leader.portrait_url ? (
                        <img
                          src={resolveImageUrl(leader.portrait_url)}
                          alt={leader.full_name}
                          className="h-full w-full object-cover object-top"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-2xl font-extrabold text-[var(--color-primary)]">
                          {leader.full_name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <p className="mt-4 font-display font-bold text-[var(--color-ink)]">{leader.full_name}</p>
                    {leader.office_title && (
                      <p className="text-xs font-semibold text-[var(--color-primary)] mt-0.5">
                        {leader.office_title}
                      </p>
                    )}
                    {leader.description && (
                      <p className="mt-2 text-xs text-[var(--color-ink-muted)] line-clamp-3 leading-relaxed">
                        {leader.description}
                      </p>
                    )}
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </section>
      )}

      {/* FAMILIES SECTION: Colorful cards with lift, photo zoom, and official family color accents */}
      <section className="py-20 sm:py-24 bg-[#F7FAFF] border-y border-[var(--color-line)]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="section-kicker">Four Pillars of Belonging</p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)] mt-2">
                Our Four Families
              </h2>
            </div>
            <Link
              to="/families"
              className="inline-flex items-center gap-2 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
            >
              Explore all families
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : families.length === 0 ? (
            <EmptyState
              title="No families published yet"
              description="Our fellowship families will appear here once configured."
            />
          ) : (
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {families.map((fam) => {
                const preset = getFamilyPresetBySlug(fam.slug);
                const accent = preset.key !== 'default' ? preset.color : fam.color_hex || '#0012D8';
                const accentSoft = preset.key !== 'default' ? preset.soft : '#ECEEFF';
                const accentText = preset.key !== 'default' ? preset.mutedText : '#0012D8';
                const famImg = imageFor(familySlotKey(fam.slug)) || resolveFamilyImage(fam.banner_image);

                return (
                  <StaggerItem key={fam.id}>
                    <InteractiveCard
                      className="group h-full bg-white rounded-2xl border border-[var(--color-line)] overflow-hidden flex flex-col sm:flex-row shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_30px_-20px_rgba(15,23,42,0.16)] hover:shadow-[0_20px_42px_-20px_rgba(15,23,42,0.22)] transition-shadow duration-300"
                    >
                      <div className="sm:w-48 h-52 sm:h-auto shrink-0 relative overflow-hidden" style={{ backgroundColor: accentSoft }}>
                        <div
                          aria-hidden="true"
                          className="h-1.5 w-full absolute top-0 left-0 z-10 sm:hidden"
                          style={{ backgroundColor: accent }}
                        />
                        <ImageWithFallback
                          src={famImg}
                          alt={fam.name}
                          className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                          fallbackLabel={fam.name}
                        />
                      </div>

                      <div className="flex-1 flex flex-col justify-between p-6 relative">
                        <div
                          aria-hidden="true"
                          className="hidden sm:block absolute top-0 left-0 right-0 h-1.5"
                          style={{ backgroundColor: accent }}
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--color-ink-muted)]">
                            <span
                              className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: accent }}
                              aria-hidden="true"
                            />
                            <span style={{ color: accentText }}>{fam.color_name}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{fam.member_count} members</span>
                          </div>
                          <h3 className="font-display text-xl font-extrabold text-[var(--color-ink)] mt-2">
                            {fam.name}
                          </h3>
                          {fam.description && (
                            <p className="text-sm text-[var(--color-ink-muted)] mt-2 leading-relaxed">
                              {fam.description}
                            </p>
                          )}
                        </div>

                        <div className="mt-5 pt-4 border-t border-[var(--color-line)] flex items-center justify-between gap-3">
                          <span className="text-xs text-[var(--color-ink-subtle)] italic line-clamp-1">
                            {fam.motto}
                          </span>
                          <Link
                            to={`/families/${fam.slug}`}
                            className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-opacity hover:opacity-80"
                            style={{ color: accentText }}
                          >
                            View Family
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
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

      {/* EVENTS SECTION: Date badges + friendly empty state with calendar link */}
      <section className="py-20 sm:py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="section-kicker">Gatherings &amp; Conferences</p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)] mt-2">
                Upcoming Events
              </h2>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-2 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
            >
              View full calendar
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : featuredEvent ? (
            <div className="space-y-8">
              {(() => {
                const featDate = parseEventDate(featuredEvent.start_at);
                return (
                  <EditorialReveal className="surface-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                    <div className="relative lg:col-span-7 aspect-[16/10] lg:aspect-auto bg-[var(--color-primary-tint)] overflow-hidden">
                      <ImageWithFallback
                        src={featuredEvent.banner_url}
                        alt={featuredEvent.title}
                        className="w-full h-full object-cover object-top"
                        fallbackLabel={featuredEvent.title}
                      />
                      <div className="absolute top-4 left-4 rounded-2xl bg-white px-3.5 py-2 text-center shadow-md border border-[var(--color-line-blue)] min-w-[64px]">
                        <span className="block text-[11px] font-bold tracking-wider text-[var(--color-primary)]">
                          {featDate.month}
                        </span>
                        <span className="block font-display text-2xl font-extrabold leading-tight text-[var(--color-ink)] tabular-nums">
                          {featDate.day}
                        </span>
                      </div>
                    </div>

                    <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between bg-white">
                      <div className="space-y-4">
                        <div className="text-xs font-semibold text-[var(--color-primary)] flex flex-wrap items-center gap-2">
                          <span>Featured Event</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--color-ink-muted)]">{featuredEvent.category}</span>
                        </div>
                        <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--color-ink)] leading-snug">
                          {featuredEvent.title}
                        </h3>
                        <p className="text-sm sm:text-base text-[var(--color-ink-muted)] leading-relaxed">
                          {featuredEvent.description}
                        </p>
                        <div className="space-y-2 pt-2 text-sm text-[var(--color-ink-muted)]">
                          <div className="flex items-center gap-2.5">
                            <Calendar className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                            <span>{featDate.full}</span>
                          </div>
                          {featuredEvent.venue && (
                            <div className="flex items-center gap-2.5">
                              <MapPin className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
                              <span>{featuredEvent.venue}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-6">
                        <Link to={`/events/${featuredEvent.slug}`} className="btn-primary px-6 py-3">
                          View Event
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </EditorialReveal>
                );
              })()}

              {secondaryEvents.length > 0 && (
                <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {secondaryEvents.map((ev) => {
                    const evDate = parseEventDate(ev.start_at);
                    return (
                      <StaggerItem key={ev.id}>
                        <InteractiveCard className="surface-card-interactive h-full p-6 flex flex-col justify-between">
                          <div className="space-y-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="rounded-xl bg-[var(--color-primary-tint)] border border-[var(--color-line-blue)] px-3 py-2 text-center min-w-[58px] shrink-0">
                                <span className="block text-[10px] font-bold tracking-wider text-[var(--color-primary)]">
                                  {evDate.month}
                                </span>
                                <span className="block font-display text-xl font-extrabold leading-tight text-[var(--color-ink)] tabular-nums">
                                  {evDate.day}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0 text-xs text-[var(--color-ink-muted)] pt-0.5">
                                <p className="font-bold text-[var(--color-primary)]">{ev.category}</p>
                                {ev.venue && <p className="truncate mt-0.5">{ev.venue}</p>}
                              </div>
                            </div>
                            <div>
                              <h4 className="font-display text-lg font-bold text-[var(--color-ink)]">
                                {ev.title}
                              </h4>
                              <p className="text-sm text-[var(--color-ink-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                                {ev.description}
                              </p>
                            </div>
                          </div>
                          <div className="mt-5 pt-4 border-t border-[var(--color-line)]">
                            <Link
                              to={`/events/${ev.slug}`}
                              className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
                            >
                              View details
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </InteractiveCard>
                      </StaggerItem>
                    );
                  })}
                </StaggerGroup>
              )}
            </div>
          ) : (
            <EmptyState
              title="No upcoming events scheduled right now"
              description="Check the full fellowship calendar for past gatherings, recurring meetings, and newly announced dates."
              action={
                <Link to="/events" className="btn-primary px-6 py-3">
                  Open Events Calendar
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          )}
        </div>
      </section>

      {/* MEMORIES GALLERY: Masonry layout, hover captions, face-safe crop, and lightbox */}
      <section className="py-20 sm:py-24 bg-[var(--color-primary-tint)]/60 border-y border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="section-kicker">Fellowship Archive</p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)] mt-2">
                Memories &amp; Moments
              </h2>
            </div>
            <Link
              to="/memories"
              className="inline-flex items-center gap-2 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
            >
              View all memories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : galleryPhotos.length > 0 ? (
            <EditorialReveal>
              <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
                {galleryPhotos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group relative block w-full break-inside-avoid rounded-2xl overflow-hidden bg-white border border-[var(--color-line)] shadow-sm text-left cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[var(--color-primary)]"
                    aria-label={`Open photo: ${photo.caption || photo.albumTitle}`}
                  >
                    <ImageWithFallback
                      src={photo.url}
                      alt={photo.caption || photo.albumTitle}
                      className={`w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105 ${
                        idx % 3 === 0 ? 'aspect-[4/5]' : idx % 3 === 1 ? 'aspect-[4/3]' : 'aspect-square'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/80 via-[#0F172A]/20 to-transparent opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 transition-opacity duration-300 flex items-end p-5">
                      <div className="text-white translate-y-1 sm:group-hover:translate-y-0 transition-transform duration-300">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                          {photo.albumTitle}
                        </p>
                        {photo.caption && (
                          <p className="text-sm font-bold mt-0.5 leading-snug">{photo.caption}</p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </EditorialReveal>
          ) : (
            <EmptyState
              title="Memories gallery is waiting for photos"
              description="Fellowship albums and highlights will appear here as photos are added in the gallery."
              action={
                <Link to="/memories" className="btn-outline px-5 py-2.5 text-sm">
                  Visit Memories Page
                </Link>
              }
            />
          )}
        </div>
      </section>

      {/* ANNOUNCEMENTS SECTION */}
      <section className="py-20 sm:py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="section-kicker">Bulletin &amp; Updates</p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)] mt-2">
                Latest Announcements
              </h2>
            </div>
            <Link
              to="/announcements"
              className="inline-flex items-center gap-2 text-sm font-bold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)]"
            >
              All announcements
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : announcements.length > 0 ? (
            <StaggerGroup className="grid grid-cols-1 gap-4">
              {announcements.slice(0, 3).map((item) => (
                <StaggerItem key={item.id}>
                  <Link
                    to="/announcements"
                    className="group surface-card-interactive p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="text-xs font-medium text-[var(--color-ink-muted)] flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[var(--color-primary)]">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {new Date(item.publish_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[var(--color-ink)] group-hover:text-[var(--color-primary)] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">{item.summary}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-primary)] whitespace-nowrap shrink-0">
                      Read more
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerGroup>
          ) : (
            <EmptyState
              title="No announcements at the moment"
              description="Updates from fellowship leadership and family coordinators will appear here."
              action={
                <Link to="/announcements" className="btn-outline px-5 py-2.5 text-sm">
                  View Announcements
                </Link>
              }
            />
          )}
        </div>
      </section>

      {/* FINAL JOIN CYF BANNER: Solid royal-cobalt contrast section matching the CYF logo */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#020284] via-[#0106B7] to-[#0012D8] px-6 py-14 sm:px-12 sm:py-20 text-center text-white shadow-[0_24px_60px_-24px_rgba(0,18,216,0.52)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/12 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#1A2EFF]/35 blur-2xl"
            />

            <div className="relative mx-auto max-w-2xl space-y-5">
              <CyfLogo size={60} ringed className="mx-auto" />
              <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-white/85">
                God is working. In us, with us and through us.
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                Become part of the CYF AVMCC family.
              </h2>
              <p className="text-base sm:text-lg text-white/88 leading-relaxed">
                Join a fellowship family, track your Bible reading plan, check in to weekly services, and grow alongside fellow young believers.
              </p>
              <div className="pt-3 flex flex-wrap justify-center gap-3.5">
                <Link to="/register" className="btn-white px-7 py-3.5 text-sm sm:text-[15px]">
                  Join CYF AVMCC
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl border border-white/45 bg-white/10 text-white text-sm sm:text-[15px] font-semibold whitespace-nowrap hover:bg-white/20 active:scale-[0.98] transition-all duration-200"
                >
                  Contact Fellowship
                </Link>
              </div>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* MEMORIES LIGHTBOX */}
      <AnimatePresence>
        {activeLightboxPhoto && lightboxIndex !== null && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeLightboxPhoto.caption || activeLightboxPhoto.albumTitle}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 bg-[#0F172A]/85 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={reduced ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: reduced ? 0 : 0.22, ease: EASE_EDITORIAL }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close photo preview"
                className="absolute top-3 right-3 z-10 h-10 w-10 rounded-full bg-white/95 text-[var(--color-ink)] hover:bg-[var(--color-primary)] hover:text-white flex items-center justify-center shadow-md transition-colors"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="relative bg-[#0F172A] flex items-center justify-center max-h-[72vh] overflow-hidden">
                <img
                  src={resolveImageUrl(activeLightboxPhoto.url)}
                  alt={activeLightboxPhoto.caption || activeLightboxPhoto.albumTitle}
                  className="max-h-[72vh] w-auto max-w-full object-contain"
                />
                {galleryPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((lightboxIndex - 1 + galleryPhotos.length) % galleryPhotos.length)
                      }
                      aria-label="Previous photo"
                      className="absolute left-3 h-10 w-10 rounded-full bg-white/90 text-[var(--color-ink)] hover:bg-white flex items-center justify-center shadow-md"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxIndex((lightboxIndex + 1) % galleryPhotos.length)}
                      aria-label="Next photo"
                      className="absolute right-3 h-10 w-10 rounded-full bg-white/90 text-[var(--color-ink)] hover:bg-white flex items-center justify-center shadow-md"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-primary)]">
                    {activeLightboxPhoto.albumTitle}
                  </p>
                  {activeLightboxPhoto.caption && (
                    <p className="text-sm sm:text-base font-semibold text-[var(--color-ink)] mt-0.5">
                      {activeLightboxPhoto.caption}
                    </p>
                  )}
                </div>
                <Link
                  to="/memories"
                  onClick={() => setLightboxIndex(null)}
                  className="btn-outline px-4 py-2 text-xs self-start sm:self-auto"
                >
                  Open Full Gallery
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
