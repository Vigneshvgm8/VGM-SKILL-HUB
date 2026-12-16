import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { COURSES_CATALOG, type CourseItem } from '../config/coursesData.js';
import { CONTACT_INFO } from '../config/programData.js';
import { getApiUrl } from '../config/api.js';
import { CinematicTextReveal } from '../components/CinematicTextReveal.js';
import { CinematicCard } from '../components/CinematicCard.js';
import {
  Check,
  ArrowRight,
  Laptop,
  Award,
  Sparkles,
  Building2,
  Clock,
  Layers
} from 'lucide-react';

const sectionAnim = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.12 },
  transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
};

export const PlansPage: React.FC = () => {
  const [courses, setCourses] = useState<CourseItem[]>(() => COURSES_CATALOG);
  const [plansLoaded, setPlansLoaded] = useState<boolean>(false);

  useEffect(() => {
    fetch(getApiUrl('/api/courses'))
      .then(res => res.json())
      .then(data => {
        if (data.courses && Array.isArray(data.courses)) {
          setCourses(data.courses);
        }
      })
      .catch(err => console.warn('Using local fallback courses:', err))
      .finally(() => setPlansLoaded(true));
  }, []);

  const domains = useMemo(() => {
    const names = Array.from(new Set(courses.map(c => c.category).filter(Boolean)));
    return names.map(name => {
      const list = courses.filter(c => c.category === name);
      const fees = list.map(c => Number(c.startingFee) || 40000);
      const minFee = Math.min(...fees);
      const maxFee = Math.max(...fees);
      const durations = Array.from(new Set(list.map(c => c.duration || `${c.durationWeeks || 6} Weeks`)));
      return {
        name,
        count: list.length,
        feeDisplay:
          minFee === maxFee
            ? `₹${minFee.toLocaleString('en-IN')}`
            : `₹${minFee.toLocaleString('en-IN')} – ₹${maxFee.toLocaleString('en-IN')}`,
        durationDisplay: durations.length === 1 ? durations[0] : '6 Weeks+',
        sampleTitles: list.slice(0, 3).map(c => c.title)
      };
    });
  }, [courses]);

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] space-y-20 pt-32 sm:pt-36 pb-20 md:pb-24 font-body selection:bg-[#43C170]/30 selection:text-[#111111]">

      {/* 1. Header Section */}
      <motion.section
        {...sectionAnim}
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center"
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1E9E54]/10 border border-[#1E9E54]/30 text-[#14723B] text-xs font-mono font-bold uppercase tracking-[0.2em] mb-5">
          <Sparkles className="w-3.5 h-3.5 text-[#1E9E54]" />
          <span>TRANSPARENT COURSE TUITION &amp; PROGRAM PLANS</span>
        </div>

        <CinematicTextReveal
          text="Course Plans & Fee Structure"
          tag="h1"
          className="text-4xl sm:text-6xl font-black text-[#111111] tracking-[-0.04em] leading-[1.06] font-heading"
        />

        <p className="text-base sm:text-lg text-[#555555] leading-relaxed mt-5 max-w-2xl mx-auto font-light">
          One-time all-inclusive tuition across all {courses.length} programs in {domains.length} domains. Includes mentor-led live sprints, project reviews, and official experience certification.
        </p>

        {/* Live Cohort Trust Banner */}
        <div className="mt-8 inline-flex flex-wrap items-center justify-center gap-3 sm:gap-6 px-6 py-3 rounded-2xl bg-[#F7F8FA] border border-black/[0.06] text-xs font-mono text-[#666666]">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#1E9E54] animate-pulse" />
            <span className="font-bold text-[#111111]">Next Cohort: 15th December 2026</span>
          </div>
          <span className="hidden sm:inline text-black/20">|</span>
          <div className="flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#1E9E54]" />
            <span>Saibaba Colony Tech Hub, Coimbatore</span>
          </div>
        </div>
      </motion.section>

      {/* 2. Domain Fee & Plan Summary Cards */}
      <motion.section
        {...sectionAnim}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {!plansLoaded
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="rounded-3xl bg-[#F7F8FA] border border-black/5 p-6 space-y-4 animate-pulse h-80">
                  <div className="h-5 w-24 bg-black/10 rounded-full" />
                  <div className="h-6 w-3/4 bg-black/10 rounded" />
                  <div className="h-8 w-32 bg-[#1E9E54]/20 rounded" />
                  <div className="h-3 w-full bg-black/5 rounded" />
                  <div className="h-3 w-5/6 bg-black/5 rounded" />
                </div>
              ))
            : domains.map((dom) => (
            <CinematicCard
              key={dom.name}
              className="h-full flex flex-col justify-between transition-all"
            >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold uppercase text-[#14723B] bg-[#E9F9EF] px-2.5 py-1 rounded-full">
                      <Layers className="w-3 h-3" />
                      <span>{dom.count} Courses</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#666666]">
                      <Clock className="w-3 h-3 text-[#1E9E54]" />
                      <span>{dom.durationDisplay}</span>
                    </span>
                  </div>

                  <h2 className="text-xl font-black text-[#111111] font-heading leading-snug">
                    {dom.name}
                  </h2>

                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-[#111111] tabular-nums font-mono">
                      {dom.feeDisplay}
                    </span>
                    <span className="text-[11px] text-[#777777]">all-inclusive</span>
                  </div>

                  <ul className="space-y-1.5 pt-2 border-t border-black/10 text-xs text-[#555555]">
                    {dom.sampleTitles.map(title => (
                      <li key={title} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[#1E9E54] shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{title}</span>
                      </li>
                    ))}
                    {dom.count > 3 && (
                      <li className="text-[11px] font-mono text-[#14723B] font-bold pl-5">
                        +{dom.count - 3} more tracks
                      </li>
                    )}
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-black/10">
                  <Link
                    to={`/courses?category=${encodeURIComponent(dom.name)}`}
                    className="w-full py-3 px-4 rounded-full text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 bg-[#111111] hover:bg-[#1E9E54] text-white"
                  >
                    <span>Explore {dom.count} Courses</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </CinematicCard>
          ))}
        </div>

        {/* Note on Discounts */}
        <div className="mt-10 bg-[#D97706]/10 border border-[#D97706]/20 rounded-2xl p-5 text-center text-xs text-[#B45309] max-w-3xl mx-auto font-mono">
          <strong>Special Offers &amp; Group Waivers:</strong> Discounts available for early cohort registrations, groups of three or more, and college tie-ups. Reach out directly at <a href={`mailto:${CONTACT_INFO.email}`} className="underline font-semibold">{CONTACT_INFO.email}</a> or apply your coupon during checkout.
        </div>
      </motion.section>

      {/* 3. Every Program Includes & Prerequisites */}
      <motion.section
        {...sectionAnim}
        className="border-y border-black/5 bg-[#F7F8FA] py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

            {/* Box 1: Every program includes */}
            <CinematicCard>
              <div className="space-y-4 h-full">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#1E9E54]" />
                  <h3 className="text-lg font-black text-[#111111] font-heading">
                    Every Program Includes
                  </h3>
                </div>
                <ul className="space-y-3 text-sm text-[#666666]">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>6-week structured training led by practicing engineers &amp; designers</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>1-on-1 mentor feedback, portfolio critiques, and live doubt clearing</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>Hybrid access: Saibaba Colony campus dev pods + live online sessions</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>Real-world capstone project &amp; GitHub / Figma portfolio deliverables</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>Official VGM Skill Hub completion certificate &amp; QR verification</span>
                  </li>
                </ul>
              </div>
            </CinematicCard>

            {/* Box 2: Prerequisites & Setup */}
            <CinematicCard>
              <div className="space-y-4 h-full">
                <div className="flex items-center gap-2">
                  <Laptop className="w-5 h-5 text-[#1E9E54]" />
                  <h3 className="text-lg font-black text-[#111111] font-heading">
                    Eligibility &amp; Setup
                  </h3>
                </div>
                <ul className="space-y-3 text-sm text-[#666666]">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>Open to college students, fresh graduates, and career transitioners</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>A working laptop (Windows, Mac, or Linux) with at least 8 GB RAM</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>Stable internet connection for hybrid lab &amp; live review sessions</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>No prior coding needed for Beginner or UI/UX &amp; Digital Skills tracks</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>Commitment of 10–15 hours per week to hands-on project sprints</span>
                  </li>
                </ul>
              </div>
            </CinematicCard>

          </div>
        </div>
      </motion.section>

    </div>
  );
};
