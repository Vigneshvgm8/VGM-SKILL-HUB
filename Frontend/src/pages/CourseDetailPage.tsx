import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { getCourseBySlug, CourseItem, COURSES_CATALOG } from '../config/coursesData.js';
import { CinematicTextReveal } from '../components/CinematicTextReveal.js';
import { CinematicCard } from '../components/CinematicCard.js';
import {
  LusionCrosshairRow,
  LusionMaskLine,
  LusionRevealBlock,
  LusionMagnetic,
  LUSION_EASE,
} from '../components/LusionMotionPrimitives.js';
import { 
  Check, 
  ArrowRight, 
  Star, 
  Clock, 
  Calendar, 
  MapPin, 
  Award, 
  ChevronDown, 
  Laptop, 
  Briefcase, 
  Terminal, 
  ExternalLink,
  ChevronRight,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';
import { CoursePurchaseModal } from '../components/CoursePurchaseModal.js';
import { ToolLogo } from '../components/ToolLogo.js';
import { getApiUrl } from '../config/api.js';

export const CourseDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [course, setCourse] = useState<CourseItem | null>(() => slug ? (getCourseBySlug(slug) || null) : null);
  const [allCourses, setAllCourses] = useState<CourseItem[]>(() => COURSES_CATALOG);
  const [loading, setLoading] = useState<boolean>(!course);
  const [apiLoaded, setApiLoaded] = useState<boolean>(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState<boolean>(false);

  useEffect(() => {
    fetch(getApiUrl('/api/courses'))
      .then(res => res.json())
      .then(data => {
        if (data.courses && Array.isArray(data.courses) && data.courses.length > 0) {
          setAllCourses(data.courses);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (slug) {
      const localMatch = getCourseBySlug(slug) || null;
      setCourse(localMatch);
      setApiLoaded(false);
      setActiveModuleIndex(0);
      setActiveFaqIndex(null);
      fetch(getApiUrl(`/api/courses/${slug}`))
        .then(res => res.json())
        .then(data => {
          if (data.course) {
            setCourse(data.course);
          }
        })
        .catch(() => {})
        .finally(() => {
          setLoading(false);
          setApiLoaded(true);
        });
    }
  }, [slug]);

  const [activeModuleIndex, setActiveModuleIndex] = useState<number>(0);
  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(null);

  if (loading && !course) {
    return (
      <div className="min-h-screen bg-[#FFFFFF] pt-36 sm:pt-40 md:pt-44 pb-24 px-4 max-w-3xl mx-auto text-center space-y-4">
        <div className="w-10 h-10 border-4 border-[#1E9E54] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-[#666666] text-sm">Loading course details...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-[#FFFFFF] pt-28 sm:pt-32 pb-24 px-4 max-w-3xl mx-auto text-center space-y-6">
        <h1 className="text-3xl font-black text-[#111111]">Course Not Found</h1>
        <p className="text-[#666666]">The requested course track does not exist or has been updated.</p>
        <Link
          to="/courses"
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] hover:bg-[#1E9E54] text-white font-semibold rounded-full transition-colors"
        >
          <span>Browse All Courses</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const planKeys = Object.keys(course.plans || {}).filter((k) => {
    if (k.startsWith('_')) return false;
    const p = course.plans?.[k];
    return Boolean(p && typeof p === 'object' && Array.isArray(p.features));
  });

  const displayCurriculum = (course.curriculum && course.curriculum.length > 0)
    ? course.curriculum
    : [
        {
          moduleNumber: 1,
          title: `${course.title} — Core Foundations & Tooling`,
          duration: `Weeks 1–${Math.max(2, Math.floor((course.durationWeeks || 6) / 2))}`,
          description: course.shortDescription || course.fullDescription,
          topics: (course.tools && course.tools.length > 0) ? course.tools : ['Core Concepts', 'Hands-on Setup', 'Best Practices'],
          handsOnProject: `Build a foundational project using ${(course.tools && course.tools[0]) || course.title} with mentor code review.`
        },
        {
          moduleNumber: 2,
          title: 'Production Implementation & Capstone Project',
          duration: `Weeks ${Math.max(2, Math.floor((course.durationWeeks || 6) / 2)) + 1}–${course.durationWeeks || 6}`,
          description: course.fullDescription || 'End-to-end production workflow, deployment, testing, and portfolio presentation.',
          topics: ['Architecture & Error Handling', 'Live Deployment', 'Code Review & Interview Prep'],
          handsOnProject: `Ship a complete production-ready ${course.title} capstone evaluated by Senior Engineers.`
        }
      ];

  const displayCareerRoles = (course.careerRoles && course.careerRoles.length > 0)
    ? course.careerRoles
    : [`${course.title} Engineer`, 'AI / Software Developer', 'Technical Solutions Associate'];

  const displayFaqs = (course.faqs && course.faqs.length > 0)
    ? course.faqs
    : [
        {
          question: 'Who can join this program?',
          answer: course.prerequisites || 'Students, fresh graduates, and working professionals looking for hands-on project experience.'
        },
        {
          question: 'Will I receive a certificate and project experience?',
          answer: 'Yes. Graduates receive an official VGM Skill Hub completion certificate and verifiable project credentials.'
        }
      ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111] pb-24 font-body pt-36 sm:pt-40 md:pt-44">
      
      {/* 1. Breadcrumbs */}
      <div className="bg-[#F7F8FA] border-b border-black/5 text-[#777777] text-xs py-3 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2">
          <Link to="/" className="hover:text-[#111111] transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5 text-black/20" />
          <Link to="/courses" className="hover:text-[#111111] transition-colors">Courses</Link>
          <ChevronRight className="w-3.5 h-3.5 text-black/20" />
          <span className="text-[#1E9E54] font-semibold truncate">{course.title}</span>
        </div>
      </div>

      {/* 2. Course Hero Section */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="bg-[#FFFFFF] text-[#111111] py-12 md:py-20 relative overflow-hidden"
      >
        {/* Gradient mesh orb top-right */}
        <div className="absolute top-0 right-0 w-[700px] h-[700px] pointer-events-none">
          <div className="animate-orb absolute top-[-150px] right-[-150px] w-[600px] h-[600px] rounded-full bg-[#1E9E54]/5 blur-[140px]" />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <div className="lg:col-span-8 space-y-6">
              
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-3">
                <span className="px-3.5 py-1 rounded-full bg-[#1E9E54]/10 border border-[#1E9E54]/30 text-[#14723B] text-xs font-bold uppercase tracking-wider font-mono">
                  {course.badge}
                </span>
                <span className="px-3.5 py-1 rounded-full bg-[#F0F2F4] border border-black/10 text-[#555555] text-xs font-medium font-mono">
                  {course.category}
                </span>
                <div className="flex items-center gap-1.5 text-xs text-[#D97706] bg-[#D97706]/10 border border-[#D97706]/20 px-3 py-1 rounded-full font-mono">
                  <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                  <span className="font-bold">{course.rating}</span>
                  <span className="text-[#777777]">({course.reviewsCount} reviews)</span>
                </div>
              </div>

              {/* Title & Headline */}
              <CinematicTextReveal
                text={course.title}
                tag="h1"
                className="text-4xl sm:text-6xl font-black text-[#111111] tracking-[-0.04em] leading-tight font-heading"
              />

              <p className="text-xl text-[#1E9E54] font-semibold leading-relaxed">
                {course.headline}
              </p>

              <p className="text-[#555555] text-base leading-relaxed max-w-3xl font-light">
                {course.fullDescription}
              </p>

              {/* Highlights Bullet Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {course.highlights.map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.45, delay: 0.1 + idx * 0.05, ease: LUSION_EASE }}
                    className="flex items-start gap-2.5 text-sm text-[#444444]"
                  >
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </motion.div>
                ))}
              </div>

              {/* Key Highlights 2-Card Strip (SkillFort-style scannable metrics) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="p-4 rounded-2xl bg-[#F7FAF8] border border-black/[0.06] space-y-1">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#14723B] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Duration &amp; Effort
                  </span>
                  <div className="text-lg font-extrabold text-[#111111] font-heading">
                    {course.duration || `${course.durationWeeks || 6} Weeks`}
                  </div>
                  <p className="text-xs text-[#666666]">
                    Live pods · 1-on-1 code reviews &amp; daily standups
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F7FAF8] border border-black/[0.06] space-y-1">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#14723B] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> Mode &amp; Cohort
                  </span>
                  <div className="text-lg font-extrabold text-[#111111] font-heading truncate" title={course.mode}>
                    {course.mode || 'Offline / Hybrid'}
                  </div>
                  <p className="text-xs text-[#666666]">
                    Next batch: <span className="font-semibold text-[#1E9E54]">{course.nextBatch}</span>
                  </p>
                </div>
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-4">
                {!apiLoaded ? (
                  <div className="h-12 w-56 rounded-full bg-[#1E9E54]/15 animate-pulse" />
                ) : (course as any).tierPricingEnabled === false ? (
                  <LusionMagnetic strength={8}>
                    <Link
                      to={`/enrol?course=${course.slug}`}
                      className="px-7 py-3.5 bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold rounded-full transition-all text-xs font-mono uppercase tracking-wider flex items-center gap-2 shadow-md hover:shadow-lg"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Enrol Now — {course.startingFeeFormatted || '₹40,000'}</span>
                    </Link>
                  </LusionMagnetic>
                ) : (
                  <LusionMagnetic strength={8}>
                    <button
                      type="button"
                      onClick={() => setShowPurchaseModal(true)}
                      className="px-7 py-3.5 bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold rounded-full transition-all text-xs font-mono uppercase tracking-wider flex items-center gap-2 cursor-pointer shadow-md hover:shadow-lg"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Purchase Course (3 Tiers)</span>
                    </button>
                  </LusionMagnetic>
                )}

                <LusionMagnetic strength={8}>
                  <Link
                    to={`/enrol?course=${course.slug}`}
                    className="lusion-cta-btn"
                  >
                    <span className="cta-dot"></span>
                    <span className="cta-text">Apply for Next Cohort</span>
                    <span className="cta-arrow">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </Link>
                </LusionMagnetic>

                <LusionMagnetic strength={6}>
                  <a
                    href={`https://wa.me/919342615913?text=Hi%20VGM%20Skill%20Hub,%20I%20am%20interested%20in%20${encodeURIComponent(course.title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3.5 bg-[#F0F2F4] hover:bg-[#E8ECEF] border border-black/10 text-[#111111] font-semibold rounded-full transition-all text-xs uppercase tracking-wider flex items-center gap-2"
                  >
                    <span>Chat with Mentor</span>
                    <ExternalLink className="w-4 h-4 text-[#666666]" />
                  </a>
                </LusionMagnetic>
              </div>

            </div>

            {/* Right Card: Quick Facts & Enrollment Snapshot */}
            <div className="lg:col-span-4">
              <CinematicCard className="bg-[#F7F8FA] border border-black/10 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 overflow-hidden">
                
                {/* Course Banner Thumbnail */}
                {course.thumbnail && (
                  <div className="rounded-t-2xl overflow-hidden -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 mb-4 border-b border-black/10">
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      className="w-full aspect-video object-cover"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <span className="text-xs font-mono font-bold text-[#777777] uppercase tracking-wider">Program Tuition</span>
                  <div className="flex items-baseline gap-2">
                    {!apiLoaded ? (
                      <div className="h-9 w-32 bg-[#1E9E54]/15 rounded animate-pulse" />
                    ) : (
                      <>
                        <span className="text-[#1E9E54] text-3xl font-black font-mono">{course.startingFeeFormatted}</span>
                        <span className="text-xs text-[#777777]">All-inclusive</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="border-t border-black/5 pt-4 space-y-3.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#666666] flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#1E9E54]" /> Duration
                    </span>
                    <span className="font-semibold text-[#111111] font-mono">{course.duration}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#666666] flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#1E9E54]" /> Next Batch
                    </span>
                    <span className="font-semibold text-[#1E9E54] font-mono">{course.nextBatch}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#666666] flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#1E9E54]" /> Delivery Mode
                    </span>
                    <span className="font-semibold text-[#111111] text-right text-xs max-w-[160px] font-mono">{course.mode}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#666666] flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-[#1E9E54]" /> Skill Level
                    </span>
                    <span className="font-semibold text-[#111111] font-mono text-xs">{course.level}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#666666] flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#1E9E54]" /> Credential
                    </span>
                    <span className="font-semibold text-[#111111] text-xs font-mono">VGM Soft Tech Verified</span>
                  </div>
                </div>

                <div className="border-t border-black/5 pt-4">
                  <Link
                    to={`/enrol?course=${course.slug}`}
                    className="w-full py-3.5 bg-[#111111] hover:bg-[#1E9E54] text-white font-bold rounded-full text-center block transition-colors shadow-sm"
                  >
                    Apply Now
                  </Link>
                  <p className="text-[11px] text-[#888888] text-center mt-2 font-mono">
                    Instant Razorpay checkout or reserve seat
                  </p>
                </div>

              </CinematicCard>
            </div>

          </div>
        </div>
      </motion.section>

      {/* 3. Skills Covered & Toolchain Stack */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16"
      >
        <div className="bg-[#F7F8FA] rounded-3xl border border-black/5 p-8 space-y-7">
          {/* Skills Covered Pill Chips */}
          {course.highlights && course.highlights.length > 0 && (
            <div className="space-y-3">
              <div>
                <span className="font-mono text-xs text-[#1E9E54] uppercase tracking-wider font-bold">SKILLS COVERED</span>
                <h2 className="text-2xl font-black text-[#111111] mt-1 font-heading">
                  Core Competencies You&apos;ll Master
                </h2>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {course.highlights.map((skill, sIdx) => (
                  <span
                    key={sIdx}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E9F7EE] border border-[#1E9E54]/15 text-[#14532D] text-xs sm:text-sm font-semibold"
                  >
                    <Check className="w-3.5 h-3.5 text-[#1E9E54] shrink-0" />
                    <span>{skill}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="max-w-2xl border-t border-black/[0.06] pt-6">
            <span className="font-mono text-xs text-[#1E9E54] uppercase tracking-wider font-bold">PRODUCTION TOOLCHAIN</span>
            <h3 className="text-xl font-black text-[#111111] mt-1 font-heading">
              Tools, Frameworks &amp; Technologies You Will Master
            </h3>
            <p className="text-sm text-[#666666] mt-1">
              Every tool taught is chosen based on live software requirements at VGM Soft Tech and enterprise hiring criteria.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {course.tools.map((tool, tIdx) => (
              <motion.div
                key={tool}
                initial={{ opacity: 0, y: 14, scale: 0.92 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: tIdx * 0.03, ease: LUSION_EASE }}
                whileHover={{ y: -4, scale: 1.05 }}
                className="group p-3 bg-white border border-black/5 rounded-xl text-center font-medium text-xs text-[#555555] flex flex-col items-center justify-center gap-2 hover:border-[#1E9E54]/50 hover:text-[#111111] transition-all shadow-2xs"
                title={tool}
              >
                <ToolLogo tool={tool} />
                <span className="truncate w-full font-mono">{tool}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 4. Interactive Curriculum Explorer + Outcomes Panel (2-Column) */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16"
      >
        <div className="space-y-6">
          <div>
            <span className="text-xs font-mono font-bold text-[#1E9E54] uppercase tracking-wider">COMPREHENSIVE SYLLABUS</span>
            <h2 className="text-3xl font-black text-[#111111] mt-1 font-heading">
              Structured Project-Based Learning Journey
            </h2>
            <p className="text-sm text-[#666666] max-w-2xl mt-1">
              Each module combines theory, live engineering demonstrations, and practical code commits pushed to your personal GitHub repository.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
            {displayCurriculum.map((mod, idx) => {
              const isOpen = activeModuleIndex === idx;
              return (
                <div
                  key={idx}
                  className={`rounded-2xl border border-black/5 overflow-hidden transition-all ${isOpen ? 'bg-[#F7F8FA] shadow-xs' : 'bg-white'}`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveModuleIndex(isOpen ? -1 : idx)}
                    className="w-full p-6 text-left flex items-center justify-between gap-4 hover:bg-black/[0.02] transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <span className="w-10 h-10 rounded-xl bg-[#1E9E54]/10 border border-[#1E9E54]/20 text-[#1E9E54] font-mono font-bold text-sm flex items-center justify-center shrink-0">
                        0{mod.moduleNumber}
                      </span>
                      <div>
                        <div className="flex items-center gap-2 text-xs font-mono text-[#777777]">
                          <span>{mod.duration}</span>
                        </div>
                        <h3 className="text-lg font-bold text-[#111111] font-heading">
                          {mod.title}
                        </h3>
                      </div>
                    </div>
                    <ChevronDown className={`w-5 h-5 text-[#777777] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-6 pb-6 pt-2 border-t border-black/5 space-y-4"
                      >
                        <p className="text-sm text-[#666666] leading-relaxed">
                          {mod.description}
                        </p>

                        <div>
                          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#777777] mb-2">
                            Key Competencies Covered:
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(mod.topics || []).map((t, tidx) => (
                              <div key={tidx} className="flex items-center gap-2 text-xs text-[#555555] bg-white px-3 py-1.5 rounded-lg border border-black/5">
                                <Check className="w-3.5 h-3.5 text-[#1E9E54] shrink-0" />
                                <span>{t}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Hands-on Project Callout */}
                        <div className="bg-[#1E9E54]/05 border border-[#1E9E54]/20 rounded-xl p-4 flex items-start gap-3">
                          <Laptop className="w-5 h-5 text-[#1E9E54] shrink-0 mt-0.5" />
                          <div>
                            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#1E9E54]">
                              Hands-On Deliverable:
                            </span>
                            <p className="text-xs sm:text-sm font-semibold text-[#111111] mt-0.5">
                              {mod.handsOnProject}
                            </p>
                          </div>
                        </div>

                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
            </div>

            {/* Right Column: Program Outcomes & Deliverables Panel */}
            <div className="lg:col-span-5 lg:sticky lg:top-28">
              <div className="rounded-3xl bg-[#F7FAF8] border border-[#1E9E54]/20 p-6 sm:p-8 space-y-6 shadow-xs">
                <div>
                  <span className="text-xs font-mono font-bold text-[#1E9E54] uppercase tracking-wider">PROGRAM OUTCOMES</span>
                  <h3 className="text-2xl font-black text-[#111111] mt-1 font-heading">
                    What You Walk Out With
                  </h3>
                  <p className="text-xs sm:text-sm text-[#555555] mt-1">
                    Concrete engineering deliverables and verified credentials ready for technical interviews.
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    'Ship real production features inside active VGM Soft Tech repositories — not toy demos.',
                    'Push clean Git branches reviewed 1-on-1 by senior engineers with architecture feedback.',
                    'Earn a QR-verified Completion Certificate & official Internship Experience Letter.',
                    'Complete mock technical interviews, resume audits, and placement referrals.'
                  ].map((outcome, oIdx) => (
                    <div key={oIdx} className="flex items-start gap-2.5 p-3 rounded-xl bg-white border border-black/[0.05] text-xs sm:text-sm text-[#333333]">
                      <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                      <span>{outcome}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-black/[0.06] pt-4 space-y-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#666666] block">
                    Capstone &amp; Weekly Deliverables
                  </span>
                  <ul className="space-y-1.5">
                    {displayCurriculum.slice(0, 3).map((m, mIdx) => (
                      <li key={mIdx} className="text-xs text-[#444444] flex items-start gap-2">
                        <Laptop className="w-3.5 h-3.5 text-[#1E9E54] shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{m.handsOnProject}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-1 flex flex-col sm:flex-row gap-3">
                  <Link
                    to={`/enrol?course=${course.slug}`}
                    className="flex-1 py-3 px-5 bg-[#1E9E54] hover:bg-[#14723B] text-white text-xs font-bold uppercase tracking-wider rounded-full text-center transition-colors"
                  >
                    Apply for Next Cohort
                  </Link>
                  <a
                    href={`https://wa.me/919342615913?text=${encodeURIComponent(`Hi VGM Skill Hub, I want to book a free demo for ${course.title}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 px-5 bg-white hover:bg-[#F0F2F4] border border-black/10 text-[#111111] text-xs font-bold uppercase tracking-wider rounded-full text-center transition-colors"
                  >
                    Book Free Demo
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 5. Plans & Pricing Comparison */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20"
      >
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <span className="text-xs font-mono font-bold text-[#1E9E54] uppercase tracking-wider">CHOOSE YOUR COMMITMENT</span>
          <h2 className="text-3xl font-black text-[#111111] font-heading">
            Transparent Plans &amp; Fee Structure
          </h2>
          <p className="text-sm text-[#666666]">
            Select the tier matching your career commitment and timeline. Every plan includes mentor access and certificates.
          </p>
        </div>

        {!apiLoaded ? (
          <div className="max-w-lg mx-auto rounded-3xl border border-black/10 bg-[#F7F8FA] p-8 space-y-4 animate-pulse">
            <div className="h-6 w-52 bg-black/10 rounded" />
            <div className="h-8 w-32 bg-[#1E9E54]/20 rounded" />
            <div className="h-3 w-full bg-black/5 rounded" />
            <div className="h-3 w-4/5 bg-black/5 rounded" />
          </div>
        ) : (course as any).tierPricingEnabled === false || planKeys.length === 0 ? (
          <div className="max-w-lg mx-auto">
            <CinematicCard
              highlight
              className="p-8 flex flex-col relative border-[#1E9E54]/40 bg-white shadow-xl ring-2 ring-[#1E9E54]/20"
            >
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-[#111111] font-heading">{course.title}</h3>
                <p className="text-xs text-[#777777] font-mono">
                  Duration: {course.duration || `${course.durationWeeks || 6} Weeks`}
                </p>
              </div>
              <div className="my-6">
                <span className="text-[#111111] text-3xl font-black font-mono">
                  {course.startingFeeFormatted || `₹${(course.startingFee || 40000).toLocaleString('en-IN')}`}
                </span>
                <span className="text-xs text-[#777777] block mt-1 font-mono">
                  Complete program fee (incl. all live labs &amp; mentorship)
                </span>
              </div>
              <div className="space-y-3 mb-8 grow">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#777777]">What's included:</span>
                {(course.highlights && course.highlights.length > 0
                  ? course.highlights
                  : ['Hands-on live project training', '1-on-1 mentor code review', 'Official certificate & experience letter']
                ).map((feat, fidx) => (
                  <div key={fidx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#555555]">
                    <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
              <Link
                to={`/enrol?course=${course.slug}`}
                className="w-full py-3.5 text-center font-bold text-sm rounded-full bg-[#1E9E54] hover:bg-[#14723B] text-white transition-all"
              >
                Enrol Now
              </Link>
            </CinematicCard>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {planKeys.map((key) => {
            const plan = course.plans[key];
            if (!plan) return null;
            const isRec = plan.recommended;

            return (
              <CinematicCard
                key={plan.id}
                highlight={isRec}
                className={`p-8 flex flex-col relative transition-all duration-300 ${
                  isRec
                    ? 'border-[#1E9E54]/40 bg-white shadow-xl ring-2 ring-[#1E9E54]/20'
                    : 'bg-[#F7F8FA] border-black/5 hover:border-black/20'
                }`}
              >
                {isRec && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 bg-[#1E9E54] text-white text-xs font-bold rounded-full uppercase tracking-wider shadow-sm font-mono">
                    Most Popular Choice
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="text-2xl font-black text-[#111111] font-heading">{plan.name}</h3>
                  <p className="text-xs text-[#777777] font-mono">Duration: {plan.duration} ({plan.weeksTotal} Weeks)</p>
                </div>

                <div className="my-6">
                  <span className="text-[#111111] text-3xl font-black font-mono">{plan.feeFormatted}</span>
                  <span className="text-xs text-[#777777] block mt-1 font-mono">One-time payment (incl. all labs)</span>
                </div>

                <div className="p-3.5 bg-white rounded-xl border border-black/5 text-xs text-[#666666] mb-6 shadow-2xs">
                  <span className="font-bold text-[#111111] block mb-0.5">Outcome:</span>
                  {plan.outcome}
                </div>

                <div className="space-y-3 mb-8 grow">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#777777]">What's included:</span>
                  {plan.features.map((feat, fidx) => (
                    <div key={fidx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#555555]">
                      <Check className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                <Link
                  to={`/enrol?course=${course.slug}&plan=${plan.id}`}
                  className={`w-full py-3.5 text-center font-bold text-sm rounded-full transition-all ${
                    isRec
                      ? 'bg-[#1E9E54] hover:bg-[#14723B] text-white shadow-sm'
                      : 'bg-[#111111] hover:bg-[#1E9E54] text-white'
                  }`}
                >
                  Select {plan.name}
                </Link>

              </CinematicCard>
            );
          })}
        </div>
        )}
      </motion.section>

      {/* 6. Career Roles & Salary Expectations */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7 }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20"
      >
        <div className="bg-[#F7F8FA] border border-black/5 text-[#111111] rounded-3xl p-8 sm:p-12 shadow-xs relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            
            <div className="lg:col-span-7 space-y-4">
              <span className="text-xs font-mono font-bold text-[#1E9E54] uppercase tracking-wider">CAREER TRAJECTORY</span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#111111] font-heading">
                Job Roles You Will Qualify For
              </h2>
              <p className="text-[#666666] text-sm leading-relaxed">
                Graduates of this track are actively hired by product firms, fast-growing startups, and IT consultancies in Tamil Nadu and nationwide.
              </p>

              <div className="flex flex-wrap gap-2 pt-2">
                {displayCareerRoles.map((role, rIdx) => (
                  <motion.span
                    key={role}
                    initial={{ opacity: 0, scale: 0.9, y: 8 }}
                    whileInView={{ opacity: 1, scale: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: rIdx * 0.05, ease: LUSION_EASE }}
                    whileHover={{ y: -2, scale: 1.04 }}
                    className="px-3.5 py-1.5 bg-white border border-black/10 rounded-full text-xs sm:text-sm text-[#14723B] font-medium shadow-2xs font-mono"
                  >
                    {role}
                  </motion.span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, ease: LUSION_EASE }}
                whileHover={{ y: -4 }}
                className="bg-white border border-black/5 rounded-2xl p-6 text-center shadow-xs flex flex-col justify-center"
              >
                <span className="text-xs text-[#777777] uppercase font-mono">Average Package</span>
                <span className="text-xl sm:text-2xl font-black text-[#1E9E54] block mt-1 font-mono whitespace-nowrap">
                  {course.averagePackage}
                </span>
                <span className="text-[11px] text-[#888888] mt-1 block">Freshers &amp; Juniors</span>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: 0.08, ease: LUSION_EASE }}
                whileHover={{ y: -4 }}
                className="bg-white border border-black/5 rounded-2xl p-6 text-center shadow-xs flex flex-col justify-center"
              >
                <span className="text-xs text-[#777777] uppercase font-mono">Highest Package</span>
                <span className="text-xl sm:text-2xl font-black text-[#D97706] block mt-1 font-mono whitespace-nowrap">
                  {course.highestPackage}
                </span>
                <span className="text-[11px] text-[#888888] mt-1 block">Top Performers</span>
              </motion.div>
            </div>

          </div>
        </div>
      </motion.section>

      {/* 7. FAQs */}
      <motion.section
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7 }}
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-20 space-y-6"
      >
        <div className="text-center space-y-2">
          <span className="text-xs font-mono font-bold text-[#1E9E54] uppercase tracking-wider">GOT QUESTIONS?</span>
          <h2 className="text-2xl sm:text-3xl font-black text-[#111111] font-heading">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {displayFaqs.map((faq, idx) => {
            const isOpen = activeFaqIndex === idx;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.05, ease: LUSION_EASE }}
                className={`rounded-2xl border border-black/5 overflow-hidden transition-all ${isOpen ? 'bg-[#F7F8FA]' : 'bg-white'}`}
              >
                <button
                  type="button"
                  onClick={() => setActiveFaqIndex(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-[#111111] text-sm sm:text-base hover:text-[#1E9E54] transition-colors cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown className={`w-4 h-4 text-[#777777] transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: LUSION_EASE }}
                      className="px-5 pb-5 text-xs sm:text-sm text-[#666666] leading-relaxed border-t border-black/5 pt-3 overflow-hidden"
                    >
                      {faq.answer}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </motion.section>

      {/* 8. Related Tracks (3-Column Grid) */}
      {(() => {
        const related = allCourses.filter(
          (c) => c.category === course.category && c.slug !== course.slug
        ).slice(0, 3);
        if (related.length === 0) return null;
        return (
          <motion.section
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.6 }}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-mono font-bold text-[#1E9E54] uppercase tracking-wider">EXPLORE MORE IN {course.category.toUpperCase()}</span>
                <h2 className="text-2xl sm:text-3xl font-black text-[#111111] mt-1 font-heading">
                  Related Engineering Tracks
                </h2>
              </div>
              <Link
                to={`/courses?category=${encodeURIComponent(course.category)}`}
                className="text-xs font-mono font-bold text-[#1E9E54] hover:underline inline-flex items-center gap-1"
              >
                <span>View all {course.category} courses</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((rel) => (
                <Link
                  key={rel.slug}
                  to={`/courses/${rel.slug}`}
                  className="group p-6 rounded-3xl bg-[#F7F8FA] hover:bg-white border border-black/[0.06] hover:border-[#1E9E54]/40 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1E9E54]/10 text-[#14723B] text-[10px] font-mono font-bold uppercase">
                        {rel.badge || 'TRACK'}
                      </span>
                      <span className="text-xs font-mono text-[#666666]">{rel.duration}</span>
                    </div>
                    <h3 className="text-lg font-black text-[#111111] group-hover:text-[#1E9E54] transition-colors font-heading">
                      {rel.title}
                    </h3>
                    <p className="text-xs text-[#666666] line-clamp-2 leading-relaxed">
                      {rel.headline}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-black/[0.06] flex items-center justify-between text-xs font-bold text-[#111111] group-hover:text-[#1E9E54]">
                    <span>{rel.startingFeeFormatted || '₹40,000'}</span>
                    <span className="inline-flex items-center gap-1">
                      View program <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </motion.section>
        );
      })()}

      {/* Course Purchase 3-Tier Modal */}
      {course && (
        <CoursePurchaseModal
          course={course}
          isOpen={showPurchaseModal}
          onClose={() => setShowPurchaseModal(false)}
        />
      )}

    </div>
  );
};
