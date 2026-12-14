import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EditorialReveal, PageTransition } from '../../components/common/MotionPrimitives';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { useSiteImage } from '../../context/SiteImagesContext';

export function AboutPage() {
  const aboutImage = useSiteImage('about_page', '/images/about_cyf_community_1796881313058.jpg');
  return (
    <PageTransition>
      <section className="pt-28 pb-16 bg-[#F5F8FC] border-b border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#2456A4]">
            Christian Youth Fellowship · AVMCC
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#17243A] mt-3 max-w-3xl">
            God is working. In us, with us and through us.
          </h1>
          <p className="text-base sm:text-lg text-[#526075] mt-5 max-w-2xl leading-relaxed">
            CYF AVMCC exists to nurture young Christians into mature disciples of Christ through Scripture, heartfelt worship, intentional family fellowship, and active ministry.
          </p>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
          <EditorialReveal className="lg:col-span-6 space-y-6">
            <h2 className="font-display text-3xl font-bold text-[#17243A]">
              Our Identity & Spiritual Mandate
            </h2>
            <p className="text-base text-[#526075] leading-relaxed">
              Rooted in Philippians 2:13, we believe God works inwardly to transform our character, walks beside us in covenant community, and ministers outwardly through our gifts to impact the church and society.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#E3EAF3]">
              <div>
                <h3 className="font-display text-base font-bold text-[#123B78]">01. Discipleship & Word</h3>
                <p className="text-sm text-[#526075] mt-1">Weekly Bible study, Daily Manna devotionals, and structured reading plans.</p>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#123B78]">02. Family Community</h3>
                <p className="text-sm text-[#526075] mt-1">Four supportive families—Agape, God’s Favor, Faith, and Jesus—ensuring every member is known.</p>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#123B78]">03. Leadership & Care</h3>
                <p className="text-sm text-[#526075] mt-1">Guided by our Chaplaincy and executive leadership with dedicated pastoral follow-up.</p>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#123B78]">04. Excellence & Service</h3>
                <p className="text-sm text-[#526075] mt-1">Raising youth who serve faithfully in worship, outreach, academics, and vocation.</p>
              </div>
            </div>
          </EditorialReveal>

          <EditorialReveal delay={0.1} className="lg:col-span-6">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E3EAF3]">
              <ImageWithFallback
                src={aboutImage}
                alt="CYF AVMCC fellowship Bible study"
                className="w-full h-full object-cover"
              />
            </div>
          </EditorialReveal>
        </div>
      </section>

      <section className="py-16 bg-[#F5F8FC] border-t border-[#E3EAF3]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#17243A]">Ready to connect with a CYF Family?</h2>
            <p className="text-sm text-[#526075] mt-1">Explore our four families or register your member profile today.</p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to="/families"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E3EAF3] bg-white text-sm font-semibold text-[#123B78] hover:bg-[#EAF1FB]"
            >
              Explore Families
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#123B78] text-white text-sm font-semibold hover:bg-[#081D3A]"
            >
              Join CYF
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
