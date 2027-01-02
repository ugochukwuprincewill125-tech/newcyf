import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EditorialReveal, StaggerGroup, StaggerItem } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { RESPONSIVE_SIZES } from '../../utils/media';
import { useSiteImages } from '../../context/SiteImagesContext';

const PILLARS = [
  {
    title: '01. Discipleship & Word',
    body: 'Weekly Bible study, Daily Manna devotionals, and structured reading plans.',
  },
  {
    title: '02. Family Community',
    body: 'Four supportive families—Agape, Lord\u2019s Favour, Triumphant, and Faith—ensuring every member is known.',
  },
  {
    title: '03. Leadership & Care',
    body: 'Guided by our Chaplaincy and executive leadership with dedicated pastoral follow-up.',
  },
  {
    title: '04. Excellence & Service',
    body: 'Raising youth who serve faithfully in worship, outreach, academics, and vocation.',
  },
];

export function AboutPage() {
  const { rawImageFor } = useSiteImages();
  const aboutImage = rawImageFor('about_page');
  return (
    <div className="bg-white text-[var(--color-ink)]">
      <section className="py-14 sm:py-20 bg-gradient-to-b from-[#ECEEFF] to-white border-b border-[var(--color-line-blue)]/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="section-kicker">Christian Youth Fellowship · AVMCC</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--color-ink)] mt-3 max-w-3xl leading-[1.08]">
            God is working. In us, with us and through us.
          </h1>
          <p className="text-base sm:text-lg text-[var(--color-ink-muted)] mt-5 max-w-2xl leading-relaxed">
            CYF AVMCC exists to nurture young Christians into mature disciples of Christ through Scripture, heartfelt worship, intentional family fellowship, and active ministry.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          <EditorialReveal className="lg:col-span-6 space-y-6">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--color-ink)]">
              Our Identity &amp; Spiritual Mandate
            </h2>
            <p className="text-base text-[var(--color-ink-muted)] leading-relaxed">
              Rooted in Philippians 2:13, we believe God works inwardly to transform our character, walks beside us in covenant community, and ministers outwardly through our gifts to impact the church and society.
            </p>
            <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              {PILLARS.map((pillar) => (
                <StaggerItem key={pillar.title}>
                  <div className="surface-card-soft h-full p-5">
                    <h3 className="font-display text-base font-bold text-[var(--color-primary)]">
                      {pillar.title}
                    </h3>
                    <p className="text-sm text-[var(--color-ink-muted)] mt-1.5 leading-relaxed">
                      {pillar.body}
                    </p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </EditorialReveal>

          <EditorialReveal delay={0.1} className="lg:col-span-6">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-[var(--color-line)] bg-[var(--color-primary-tint)] shadow-[0_20px_50px_-24px_rgba(0,18,216,0.22)]">
              <ImageWithFallback
                src={aboutImage}
                alt="CYF AVMCC fellowship Bible study"
                className="w-full h-full object-cover object-top"
                widths={[480, 768, 1024]}
                sizes={RESPONSIVE_SIZES.about}
                defaultWidth={768}
                loading="eager"
                fetchPriority="high"
              />
            </div>
          </EditorialReveal>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0012D8] text-white px-7 py-10 sm:px-12 sm:py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-[0_22px_50px_-24px_rgba(0,18,216,0.5)]">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                Ready to connect with a CYF Family?
              </h2>
              <p className="text-sm sm:text-base text-white/85 mt-1.5">
                Explore our four families or register your member profile today.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/families"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/45 bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition-colors"
              >
                Explore Families
              </Link>
              <Link to="/register" className="btn-white px-6 py-3">
                Join CYF
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
