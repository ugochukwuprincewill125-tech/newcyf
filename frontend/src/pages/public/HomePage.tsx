import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import { EditorialReveal, InteractiveCard, PageTransition } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { resolveFamilyImage, familySlotKey } from '../../utils/media';
import { useSiteImages } from '../../context/SiteImagesContext';
import { LoadingSkeleton, ErrorState } from '../../components/ui/StateViews';
import { familyService } from '../../services/family.service';
import { eventService } from '../../services/event.service';
import { contentService } from '../../services/content.service';
import type { AnnouncementItem, CurrentChaplain, EventItem, Family, HistoricalLeader, MediaAlbum } from '../../types';
import { resolveImageUrl } from '../../utils/media';

export function HomePage() {
  const { imageFor } = useSiteImages();
  const heroImgRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [families, setFamilies] = useState<Family[]>([]);
  const [chaplain, setChaplain] = useState<CurrentChaplain | null>(null);
  const [leaders, setLeaders] = useState<HistoricalLeader[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [albums, setAlbums] = useState<MediaAlbum[]>([]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Each section loads independently, so one failing request never blanks the others.
      const [famRes, chapRes, evRes, annRes, galRes, leadRes] = await Promise.allSettled([
        familyService.list(),
        contentService.getCurrentChaplain(),
        eventService.list('upcoming'),
        eventService.listAnnouncements(),
        contentService.listGalleryAlbums(),
        contentService.listLeadershipArchive(undefined, true),
      ]);
      const failed: string[] = [];
      if (famRes.status === 'fulfilled') setFamilies(famRes.value); else failed.push('families');
      if (chapRes.status === 'fulfilled') setChaplain(chapRes.value); else failed.push('the Chaplain');
      if (evRes.status === 'fulfilled') setEvents(evRes.value); else failed.push('events');
      if (annRes.status === 'fulfilled') setAnnouncements(annRes.value); else failed.push('announcements');
      if (galRes.status === 'fulfilled') setAlbums(galRes.value); else failed.push('the gallery');
      if (leadRes.status === 'fulfilled') setLeaders(leadRes.value); else failed.push('leaders');
      if (failed.length) setError(`Some sections could not load (${failed.join(', ')}). The rest of the page is shown.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !heroImgRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        heroImgRef.current,
        { scale: 1.06 },
        { scale: 1, duration: 2.2, ease: 'power2.out' }
      );
    });
    return () => ctx.revert();
  }, []);

  const featuredEvent = events.find((e) => Boolean(e.is_featured)) || events[0];
  const secondaryEvents = events.filter((e) => e.id !== featuredEvent?.id).slice(0, 2);
  const galleryPhotos = albums.flatMap((a) => a.items.map((item) => ({ ...item, albumTitle: a.title }))).slice(0, 5);

  return (
    <PageTransition>
      {/* SECTION 2: CINEMATIC HERO */}
      <section className="relative min-h-[88vh] flex items-end bg-[#081D3A] text-white overflow-hidden">
        <div ref={heroImgRef} className="absolute inset-0 will-change-transform">
          <ImageWithFallback
            src={imageFor('landing_hero', '/images/hero_cyf_fellowship_1796881309648.jpg')}
            alt="Christian Youth Fellowship AVMCC sanctuary worship gathering"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081D3A]/95 via-[#081D3A]/65 to-[#123B78]/45" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 pt-28 pb-16 sm:pb-24">
          <div className="max-w-3xl space-y-6">
            <p className="text-xs sm:text-sm font-semibold tracking-[0.18em] uppercase text-[#EAF1FB]/90">
              God is working. In us, with us and through us.
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-white">
              Where young believers grow together in Christ.
            </h1>
            <p className="text-base sm:text-lg text-[#EAF1FB]/85 leading-relaxed max-w-2xl">
              Christian Youth Fellowship, AVMCC is a vibrant home of Scripture, worship, four united fellowship families, and purposeful service.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to="/about"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-white text-[#123B78] text-sm font-bold hover:bg-[#EAF1FB] transition-colors"
              >
                Discover CYF
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-white/40 bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition-colors"
              >
                Become a Member
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: ABOUT CYF AVMCC (Asymmetric Editorial Composition) */}
      <section className="py-20 sm:py-28 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">
                About CYF AVMCC
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17243A] leading-tight">
                A generation anchored in faith, fellowship, and excellence.
              </h2>
              <p className="text-base text-[#526075] leading-relaxed">
                Every Sunday and midweek gathering at AVMCC brings young people together across four close-knit families to study the Word, pray earnestly, build lifelong friendships, and serve our church and city.
              </p>
              <div className="pt-2">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#123B78] hover:text-[#2456A4] transition-colors"
                >
                  Learn more about our vision
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E3EAF3]">
                <ImageWithFallback
                  src={imageFor('landing_about', '/images/about_cyf_community_1796881313058.jpg')}
                  alt="CYF AVMCC youth studying Scripture together in small groups"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="mt-3 text-xs text-[#526075]">
                Small group Bible study and discipleship conversations at CYF AVMCC.
              </p>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {error && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-12">
          <ErrorState message={error} onRetry={loadData} />
        </div>
      )}

      {/* SECTION 4: CURRENT CHAPLAIN SPOTLIGHT */}
      <section className="py-20 sm:py-24 bg-[#081D3A] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : chaplain ? (
            <EditorialReveal className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-5">
                <div className="aspect-[3/4] max-w-md mx-auto lg:mx-0 rounded-xl overflow-hidden border border-white/15">
                  <ImageWithFallback
                    src={chaplain.portrait_url || imageFor('chaplain_portrait', '/images/chaplain_portrait_1796881309696.jpg')}
                    alt={chaplain.full_name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="lg:col-span-7 space-y-5">
                <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#EAF1FB]/75">
                  Current Chaplaincy
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  {chaplain.full_name}
                </h2>
                <p className="text-sm font-medium text-[#EAF1FB]/80">{chaplain.official_title}</p>
                <p className="text-lg text-white/95 leading-relaxed font-medium">
                  {chaplain.introduction}
                </p>
                <p className="text-sm text-[#EAF1FB]/75 leading-relaxed max-w-2xl">
                  {chaplain.biography}
                </p>
                <div className="pt-4 flex flex-wrap items-center gap-6">
                  <Link
                    to="/chaplain"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#123B78] text-sm font-bold hover:bg-[#EAF1FB] transition-colors"
                  >
                    Read Chaplain Profile
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/leadership"
                    className="text-sm font-medium text-white/85 hover:text-white underline underline-offset-4"
                  >
                    View Historical Leadership Archive
                  </Link>
                </div>
              </div>
            </EditorialReveal>
          ) : null}
        </div>
      </section>

      {/* CURRENT LEADERS (managed in Admin > Leadership) */}
      {leaders.length > 0 && (
        <section className="py-16 sm:py-20 bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <EditorialReveal>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">Our leadership</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17243A]">Current leaders</h2>
            </EditorialReveal>
            <ul className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
              {leaders.map((leader) => (
                <li key={leader.id} className="text-center">
                  <div className="mx-auto h-28 w-28 overflow-hidden rounded-full border border-[#E3EAF3] bg-[#F5F8FC]">
                    {leader.portrait_url ? (
                      <img src={resolveImageUrl(leader.portrait_url)} alt={leader.full_name} className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-[#526075]">{leader.full_name.charAt(0)}</div>
                    )}
                  </div>
                  <p className="mt-3 font-semibold text-[#17243A]">{leader.full_name}</p>
                  <p className="text-xs text-[#526075]">{leader.office_title}</p>
                  {leader.description && <p className="mt-1 text-xs text-[#526075] line-clamp-3">{leader.description}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* SECTION 5: OUR FAMILIES */}
      <section className="py-20 sm:py-28 bg-[#F5F8FC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">
                Four Pillars of Belonging
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17243A] mt-2">
                Our Four Families
              </h2>
            </div>
            <Link
              to="/families"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#123B78] hover:text-[#2456A4]"
            >
              Explore all families
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {families.map((fam) => (
                <InteractiveCard
                  key={fam.id}
                  className="group bg-white rounded-xl border border-[#E3EAF3] overflow-hidden flex flex-col sm:flex-row"
                >
                  <div className="sm:w-44 h-48 sm:h-auto shrink-0 overflow-hidden bg-[#EAF1FB]">
                    <ImageWithFallback
                      src={resolveFamilyImage(fam.banner_image) || imageFor(familySlotKey(fam.slug))}
                      alt={fam.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2.5 text-xs font-semibold text-[#526075]">
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: fam.color_hex }}
                          aria-hidden="true"
                        />
                        <span>{fam.color_name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{fam.member_count} members</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-[#17243A] mt-2">
                        {fam.name}
                      </h3>
                      <p className="text-sm text-[#526075] mt-2 leading-relaxed">
                        {fam.description}
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-[#E3EAF3] flex items-center justify-between">
                      <span className="text-xs text-[#526075] italic line-clamp-1">
                        {fam.motto}
                      </span>
                      <Link
                        to={`/families/${fam.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123B78] hover:text-[#2456A4] whitespace-nowrap shrink-0 ml-3"
                      >
                        View Family
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </InteractiveCard>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 6: EVENTS */}
      <section className="py-20 sm:py-28 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">
                Gatherings & Conferences
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17243A] mt-2">
                Upcoming & Featured Events
              </h2>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#123B78] hover:text-[#2456A4]"
            >
              View full calendar
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingSkeleton rows={2} />
          ) : featuredEvent ? (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-[#E3EAF3] overflow-hidden bg-[#F5F8FC]">
                <div className="lg:col-span-7 aspect-[16/9] lg:aspect-auto">
                  <ImageWithFallback
                    src={featuredEvent.banner_url}
                    alt={featuredEvent.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-between bg-white">
                  <div className="space-y-4">
                    <div className="text-xs font-semibold text-[#2456A4] flex flex-wrap items-center gap-2">
                      <span>Featured Event</span>
                      <span aria-hidden="true">·</span>
                      <span>{featuredEvent.category}</span>
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#17243A] leading-snug">
                      {featuredEvent.title}
                    </h3>
                    <p className="text-sm text-[#526075] leading-relaxed">
                      {featuredEvent.description}
                    </p>
                    <div className="space-y-2 pt-2 text-xs text-[#526075]">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-[#123B78]" />
                        <span>{new Date(featuredEvent.start_at).toLocaleDateString(undefined, { dateStyle: 'long' })}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-[#123B78]" />
                        <span>{featuredEvent.venue}</span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-6">
                    <Link
                      to={`/events/${featuredEvent.slug}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A] transition-colors"
                    >
                      View Event
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>

              {secondaryEvents.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {secondaryEvents.map((ev) => (
                    <InteractiveCard
                      key={ev.id}
                      className="rounded-xl border border-[#E3EAF3] bg-white p-6 flex flex-col justify-between"
                    >
                      <div>
                        <div className="text-xs text-[#526075] flex items-center gap-2">
                          <span className="font-semibold text-[#2456A4]">{ev.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{new Date(ev.start_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ev.venue}</span>
                        </div>
                        <h4 className="font-display text-lg font-bold text-[#17243A] mt-2">{ev.title}</h4>
                        <p className="text-sm text-[#526075] mt-2 line-clamp-2">{ev.description}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#E3EAF3]">
                        <Link
                          to={`/events/${ev.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123B78] hover:text-[#2456A4]"
                        >
                          View Event Details
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </InteractiveCard>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </section>

      {/* SECTION 7: MEMORIES GALLERY */}
      <section className="py-20 sm:py-28 bg-[#F5F8FC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">
                Fellowship Archive
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17243A] mt-2">
                Memories & Moments
              </h2>
            </div>
            <Link
              to="/memories"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#123B78] hover:text-[#2456A4]"
            >
              View Memories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5">
            {galleryPhotos.map((photo, idx) => {
              const spanClass =
                idx === 0
                  ? 'lg:col-span-6 aspect-[16/10]'
                  : idx === 1
                  ? 'lg:col-span-6 aspect-[16/10]'
                  : 'lg:col-span-4 aspect-[4/3]';
              return (
                <Link
                  key={photo.id}
                  to="/memories"
                  className={`${spanClass} group relative rounded-xl overflow-hidden border border-[#E3EAF3] bg-white block`}
                >
                  <ImageWithFallback
                    src={photo.url}
                    alt={photo.caption || photo.albumTitle}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081D3A]/80 via-transparent to-transparent flex items-end p-5">
                    <div className="text-white">
                      <p className="text-[11px] uppercase tracking-wider text-white/75">{photo.albumTitle}</p>
                      <p className="text-sm font-semibold mt-0.5">{photo.caption}</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 8: ANNOUNCEMENTS */}
      <section className="py-20 sm:py-28 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">
                Bulletin & Updates
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#17243A] mt-2">
                Latest Announcements
              </h2>
            </div>
            <Link
              to="/announcements"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#123B78] hover:text-[#2456A4]"
            >
              All announcements
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="divide-y divide-[#E3EAF3] border-y border-[#E3EAF3]">
            {announcements.slice(0, 3).map((item) => (
              <div key={item.id} className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 max-w-3xl">
                  <div className="text-xs text-[#526075] flex items-center gap-2">
                    <span className="font-semibold text-[#2456A4]">{item.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(item.publish_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#17243A]">{item.title}</h3>
                  <p className="text-sm text-[#526075]">{item.summary}</p>
                </div>
                <Link
                  to="/announcements"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123B78] hover:text-[#2456A4] whitespace-nowrap shrink-0"
                >
                  Read More
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9: FINAL CALL TO ACTION */}
      <section className="py-20 sm:py-24 bg-[#123B78] text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#EAF1FB]/80">
            God is working. In us, with us and through us.
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Become part of the CYF AVMCC family.
          </h2>
          <p className="text-base sm:text-lg text-[#EAF1FB]/85 max-w-2xl mx-auto">
            Join a fellowship family, track your Bible reading plan, check in to weekly services, and grow alongside fellow young believers.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="px-6 py-3.5 rounded-lg bg-white text-[#123B78] text-sm font-bold hover:bg-[#EAF1FB] transition-colors"
            >
              Join CYF AVMCC
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3.5 rounded-lg border border-white/35 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
            >
              Contact Fellowship
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
