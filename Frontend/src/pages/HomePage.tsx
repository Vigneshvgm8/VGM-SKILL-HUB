import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { CourseItem, COURSES_CATALOG } from '../config/coursesData.js';
import { getApiUrl } from '../config/api.js';
import { PLACEMENT_STATS, HIRING_PARTNERS, ALUMNI_STORIES } from '../config/placementsData.js';
import { SyllabusDownloadModal } from '../components/SyllabusDownloadModal.js';
import { CinematicBackground } from '../components/CinematicBackground.js';
import { CinematicCard } from '../components/CinematicCard.js';
import { CinematicCardStack } from '../components/CinematicCardStack.js';
import { CinematicTextReveal } from '../components/CinematicTextReveal.js';
import { CinematicImageExpand } from '../components/CinematicImageExpand.js';
import { CinematicMarquee } from '../components/CinematicMarquee.js';
import { AnimatedCounter } from '../components/AnimatedCounter.js';
import { MotionGridCanvas } from '../components/MotionGridCanvas.js';
import {
  LusionCrosshairRow,
  LusionFeaturedCard,
  LusionMaskLine,
  LusionRevealBlock,
  LusionMagnetic,
  LusionDivider,
  LUSION_EASE,
} from '../components/LusionMotionPrimitives.js';
import {
  ArrowRight,
  Check,
  Cpu,
  Clock,
  MapPin,
  Award,
  Building2,
  Star,
  ArrowUpRight,
  Download,
  Sparkles,
  ShieldCheck,
  Zap,
  Play,
  CheckCircle2,
  Terminal,
  GitBranch,
  FileCode,
  Users,
  Code,
  Laptop,
  Briefcase,
  GraduationCap,
  FileText,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pause,
  ArrowLeft,
  Layers,
  Shield,
  RotateCcw
} from 'lucide-react';

const easeOut = [0.16, 1, 0.3, 1] as const;

// 4-Phase Internship Daily Routine Data
const INTERNSHIP_ROUTINE = [
  {
    time: '09:30 AM',
    phase: 'Phase 01',
    title: 'Agile Standup & Sprint Backlog',
    tag: 'STUDY & ALIGN',
    desc: 'Join your assigned developer pod. Review yesterday’s pull requests, resolve blockers with the senior engineering lead, and pick your active sprint tickets.',
    deliverable: 'Jira Sprint Ticket Assignment & Git Branch Scaffolding',
    icon: Users,
    color: '#1E9E54',
  },
  {
    time: '11:00 AM',
    phase: 'Phase 02',
    title: 'Live Production Feature Coding',
    tag: 'HANDS-ON REPO',
    desc: 'Work directly inside active VGM client repositories. Write clean TypeScript, Flutter, or Python modules using modern patterns, state machines, and AI APIs.',
    deliverable: 'Feature Commits & Unit Test Suite Pass',
    icon: Code,
    color: '#0284C7',
  },
  {
    time: '03:30 PM',
    phase: 'Phase 03',
    title: '1-on-1 Senior Staff Code Audits',
    tag: 'MENTOR AUDIT',
    desc: 'Submit your Pull Request. Sit 1-on-1 with a senior architect to walk through edge cases, async performance, memory leak profiling, and API security.',
    deliverable: 'Staff-Approved Pull Request & Merged to Staging',
    icon: GitBranch,
    color: '#8B5CF6',
  },
  {
    time: '05:30 PM',
    phase: 'Phase 04',
    title: 'CI/CD Deploy & Experience Logging',
    tag: 'PRODUCTION SHIP',
    desc: 'Watch your code build and pass cloud automated deployment checks. Every completed sprint module logs verifiable experience credits for your official relieving letter.',
    deliverable: 'Live Cloud Endpoint & Experience Credential Entry',
    icon: ShieldCheck,
    color: '#D97706',
  },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseItem[]>(() => COURSES_CATALOG);
  const [activeCodeTab, setActiveCodeTab] = useState<'flutter' | 'git' | 'backend'>('flutter');
  const [activeRoutineIndex, setActiveRoutineIndex] = useState<number>(0);
  const [activeDeliverableTab, setActiveDeliverableTab] = useState<'letter' | 'certificate' | 'github'>('letter');
  const [featuredCategory, setFeaturedCategory] = useState<string>('All');
  const [activeSort, setActiveSort] = useState<'Featured' | 'Popular' | 'Recent'>('Featured');
  const [isSyllabusModalOpen, setIsSyllabusModalOpen] = useState<boolean>(false);
  const [syllabusCourseSlug, setSyllabusCourseSlug] = useState<string>('ai-mobile-app');
  const scrollBarRef = useRef<HTMLDivElement>(null);

  // Interactive Live Sprint Simulator State
  const [testState, setTestState] = useState<'idle' | 'running' | 'passed'>('idle');
  const [testLogs, setTestLogs] = useState<string[]>([]);

  useEffect(() => {
    fetch(getApiUrl('/api/courses'))
      .then(res => res.json())
      .then(data => {
        if (data.courses && Array.isArray(data.courses) && data.courses.length > 0) {
          setCourses(data.courses);
        }
      })
      .catch(() => { });
  }, []);

  useEffect(() => {
    let rafId = 0;
    const updateScrollBar = () => {
      rafId = 0;
      const el = scrollBarRef.current;
      if (!el) return;
      const scrollTotal = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollTotal > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollTotal)) : 0;
      el.style.transform = `scaleX(${ratio})`;
    };
    const handleScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScrollBar);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    updateScrollBar();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Run Test Sprint Simulation
  const handleRunSprintTests = () => {
    if (testState === 'running') return;
    setTestState('running');
    setTestLogs(['$ npx vitest run --reporter=verbose sprint_audit.test.ts']);

    setTimeout(() => {
      setTestLogs(prev => [
        ...prev,
        '✓ [AUTH] Bearer token validation middleware (18ms)',
        '✓ [STREAM] Gemini 1.5 Flash generative chunk latency < 120ms (42ms)'
      ]);
    }, 600);

    setTimeout(() => {
      setTestLogs(prev => [
        ...prev,
        '✓ [DB] Supabase PostgreSQL query pool health (14ms)',
        '✓ [SECURITY] Zod input sanitization & rate limit checks (12ms)'
      ]);
    }, 1200);

    setTimeout(() => {
      setTestLogs(prev => [
        ...prev,
        '✓ [BUILD] Production bundle size verified under budget (154 kB)',
        '======================================================',
        'STATUS: 5 passed in 238ms • Ready for Senior Staff PR Merge!'
      ]);
      setTestState('passed');
    }, 1800);
  };

  const handleResetTest = () => {
    setTestState('idle');
    setTestLogs([]);
  };

  const flutterCode = `// lib/features/ai_assistant/gemini_service.dart
import 'package:google_generative_ai/google_generative_ai.dart';

class GeminiMobileService {
  final GenerativeModel _model;
  
  GeminiMobileService({required String apiKey}) 
    : _model = GenerativeModel(
        model: 'gemini-1.5-flash', 
        apiKey: apiKey
      );

  Stream<String> generateStreamingPlan(String topic) async* {
    final prompt = 'Build a production engineering sprint plan for: $topic';
    final response = _model.generateContentStream([Content.text(prompt)]);
    await for (final chunk in response) {
      if (chunk.text != null) yield chunk.text!;
    }
  }
}`;

  const gitCode = `# Live engineering workflow in VGM Soft Tech internship pods
$ git checkout -b feat/speech-recognition
$ flutter pub add speech_to_text
$ git commit -m "feat(voice): add offline speech input with fallback"
$ git push origin feat/speech-recognition
# Open Pull Request -> Senior Architect Review -> Automated Staging CI/CD`;

  const backendCode = `// src/controllers/enrollment.controller.ts
import { Request, Response } from 'express';
import { SupabaseService } from '../services/supabase.js';
import { enrollmentSchema } from '../validators/enrollment.js';

export async function createStudentEnrollment(req: Request, res: Response) {
  const validated = enrollmentSchema.parse(req.body);
  const enrollment = await SupabaseService.createEnrolment(validated);
  return res.status(201).json({ success: true, enrollment });
}`;

  const filteredCourses = useMemo(() => {
    return courses
      .filter(c => featuredCategory === 'All' || c.category === featuredCategory)
      .sort((a, b) => {
        if (activeSort === 'Popular') return (b.rating || 5) - (a.rating || 5);
        if (activeSort === 'Recent') return b.id.localeCompare(a.id);
        return 0;
      });
  }, [courses, featuredCategory, activeSort]);

  const trackCategories = useMemo(() => {
    const names = Array.from(new Set(courses.map(c => c.category).filter(Boolean)));
    return names.map((name) => {
      const catCourses = courses.filter(c => c.category === name);
      return {
        name,
        courses: catCourses,
        sampleTitles: catCourses.slice(0, 3).map(c => c.title),
      };
    });
  }, [courses]);

  const [activeTrackIndex, setActiveTrackIndex] = useState(0);
  const [isTrackCarouselPaused, setIsTrackCarouselPaused] = useState(false);

  useEffect(() => {
    if (isTrackCarouselPaused || trackCategories.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveTrackIndex(prev => (prev + 1) % trackCategories.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isTrackCarouselPaused, trackCategories.length]);

  const safeTrackIndex = trackCategories.length > 0 ? activeTrackIndex % trackCategories.length : 0;
  const prevTrackIndex = trackCategories.length > 0 ? (safeTrackIndex - 1 + trackCategories.length) % trackCategories.length : 0;
  const nextTrackIndex = trackCategories.length > 0 ? (safeTrackIndex + 1) % trackCategories.length : 0;

  return (
    <div className="relative bg-[#FFFFFF] text-[#111111] min-h-screen selection:bg-[#43C170]/30 selection:text-[#111111]">

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* FRESH CINEMATIC AMBIENT BACKGROUND                         */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <CinematicBackground />

      {/* Top Scroll Progress Hairline (GPU transform, zero React re-renders) */}
      <div
        ref={scrollBarRef}
        className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-transparent via-[#1E9E54] to-[#43C170] z-50 origin-left pointer-events-none will-change-transform"
        style={{ transform: 'scaleX(0)' }}
      />

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 1. SECTION: MOTIONSITES CINEMATIC HERO (#home-hero)          */}
      {/*    (100% UNTOUCHED AS EXPLICITLY REQUESTED BY USER)          */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section
        id="home-hero"
        className="relative z-10 flex flex-col justify-center px-4 sm:px-8 lg:px-12 pt-28 sm:pt-36 pb-16 overflow-hidden bg-[#09090b] min-h-[78vh] lg:min-h-[84vh]"
      >
        {/* Interactive 3D Illuminated Tile Grid with Mouse Spotlight Glow */}
        <MotionGridCanvas theme="emerald" lightElementId="home-hero-title" />

        {/* Centered Hero Content */}
        <div className="max-w-4xl mx-auto w-full text-center relative z-10 my-auto flex flex-col items-center justify-center py-2">

          {/* Cinematic Headline with MotionSites Signature Shifting Gradient */}
          <h1
            id="home-hero-title"
            className="text-4xl sm:text-6xl md:text-7xl lg:text-[4.75rem] font-black tracking-[-0.035em] uppercase text-center text-white leading-[1.02] max-w-4xl mx-auto"
          >
            <span className="block">We Engineer</span>
            <span className="block mt-1 sm:mt-2">
              <span className="relative inline-block">
                {/* Main Shifting Gradient Text */}
                <span
                  className="animate-gradient-shift"
                  style={{
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    color: 'transparent',
                    backgroundSize: '200% 200%',
                    backgroundImage: 'radial-gradient(80.17% 109.2% at var(--gradient-x, 44.373%) var(--gradient-y, 35.1526%), rgb(200, 255, 225) 0%, rgb(67, 219, 133) 42.83%, rgb(20, 150, 75) 88.38%)'
                  }}
                >
                  Industry Developers
                </span>
                {/* Blurred Radiant Glow Clone (MotionSites Superpowers Glow Effect) */}
                <span
                  className="animate-gradient-shift select-none"
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    right: 0,
                    bottom: 0,
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    color: 'transparent',
                    backgroundSize: '200% 200%',
                    backgroundImage: 'radial-gradient(80.17% 109.2% at var(--gradient-x, 44.373%) var(--gradient-y, 35.1526%), rgb(200, 255, 225) 0%, rgb(67, 219, 133) 42.83%, rgb(20, 150, 75) 88.38%)',
                    filter: 'blur(16px)',
                    mixBlendMode: 'screen',
                    opacity: 0.85,
                    pointerEvents: 'none',
                    zIndex: 2
                  }}
                >
                  Industry Developers
                </span>
              </span>
            </span>
            <span className="block mt-1 sm:mt-2 text-white">Through Production Code.</span>
          </h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.7, ease: easeOut }}
            className="text-sm sm:text-base text-[#CBD5E1] text-center max-w-2xl mx-auto mt-5 leading-relaxed font-light"
          >
            Work on live client repositories inside <strong className="text-white font-semibold">VGM Soft Tech</strong> in Coimbatore. Build scalable full-stack and mobile applications under Senior Staff Engineers with 100% placement support.
          </motion.p>

          {/* MotionSites Glowing Pill Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6, ease: easeOut }}
            className="flex flex-wrap items-center justify-center gap-3.5 pt-7"
          >
            {/* Primary MotionSites Pill Button */}
            <Link
              to="/courses"
              className="flex items-center justify-center gap-1.5 px-8 py-3.5 text-sm sm:text-base font-semibold rounded-full border-t-2 border-white cursor-pointer hover:opacity-90 hover:scale-[1.02] transition-all duration-200 shadow-[0_10px_30px_rgba(30,158,84,0.4)]"
              style={{
                backgroundImage: 'linear-gradient(to top, rgb(20, 120, 60) 15%, rgb(67, 193, 112) 85%)',
                color: '#FFFFFF'
              }}
            >
              <span>Explore All Tracks →</span>
            </Link>

            {/* Secondary Frosted Glass Pill */}
            <Link
              to="/enrol"
              className="flex items-center justify-center gap-1.5 px-7 py-3.5 text-sm sm:text-base font-semibold rounded-full border border-white/20 bg-white/10 hover:bg-white/15 text-white backdrop-blur-md hover:scale-[1.02] transition-all duration-200"
            >
              <span>Enrol Directly</span>
              <ArrowUpRight className="w-4 h-4 text-[#43C170]" />
            </Link>

            {/* Syllabus Modal Trigger */}
            <button
              type="button"
              onClick={() => {
                setSyllabusCourseSlug('ai-mobile-app');
                setIsSyllabusModalOpen(true);
              }}
              className="flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/15 hover:border-[#43C170]/60 bg-black/40 hover:bg-black/60 text-[#CBD5E1] hover:text-white text-xs font-semibold uppercase tracking-wider transition-all backdrop-blur-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#43C170]" />
              <span>Get 2026 Syllabus</span>
            </button>
          </motion.div>

          {/* Key Trust Metrics */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45, duration: 0.7 }}
            className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 mt-8 pt-6 border-t border-white/10 font-mono text-[11px] sm:text-xs uppercase tracking-wider text-[#94A3B8]"
          >
            <div className="flex items-center gap-2">
              <span className="font-heading text-lg sm:text-xl font-black text-white">400+</span>
              <span>Hrs Live Code</span>
            </div>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1E9E54] hidden sm:block"></span>
            <div className="flex items-center gap-2">
              <span className="font-heading text-lg sm:text-xl font-black text-[#43C170]">94.8%</span>
              <span>Placement Rate</span>
            </div>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1E9E54] hidden sm:block"></span>
            <div className="flex items-center gap-2">
              <span className="font-heading text-lg sm:text-xl font-black text-white">450+</span>
              <span>Hiring Partners</span>
            </div>
          </motion.div>

        </div>

      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 2. SECTION: STATS STRIP WITH CINEMATIC TELEMETRY (#home-stats) */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="relative z-10 border-y border-black/[0.08] bg-[#F8FAFC] py-14 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-10">

          {/* Live Cohort Status Banner */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-emerald-500/20 shadow-xs"
          >
            <div className="flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1E9E54] opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#1E9E54]" />
              </span>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#14723B]">
                Academic Cohort 2026 Admissions Open
              </span>
              <span className="hidden sm:inline-block text-black/20">|</span>
              <span className="text-xs text-[#555555] font-medium hidden sm:inline-block">
                Coimbatore On-Campus Pods &amp; Live Remote Internship Seats
              </span>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#14723B] font-bold border border-emerald-200">
                Next Batch: 15th December 2026
              </span>
              <Link
                to="/enrol"
                className="text-[#1E9E54] hover:text-[#14723B] font-bold flex items-center gap-1 group"
              >
                <span>Reserve Seat</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
          </motion.div>

          {/* 3 Interactive Metric Telemetry Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">

            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.05 }}
              className="p-6 rounded-3xl bg-white border border-black/[0.08] hover:border-emerald-500/40 hover:shadow-[0_20px_40px_-15px_rgba(30,158,84,0.12)] transition-all group"
            >
              <span className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#1E9E54] block tabular-nums tracking-tight font-heading group-hover:scale-105 transition-transform">
                <AnimatedCounter value={PLACEMENT_STATS.highestPackage} />
              </span>
              <p className="text-xs text-[#111111] font-heading font-bold uppercase tracking-wider mt-2">Highest Tech CTC</p>
              <p className="text-[11px] text-[#777777] font-mono mt-0.5">Top Product Engineering Role</p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.18 }}
              className="p-6 rounded-3xl bg-white border border-black/[0.08] hover:border-emerald-500/40 hover:shadow-[0_20px_40px_-15px_rgba(30,158,84,0.12)] transition-all group"
            >
              <span className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#1E9E54] block tabular-nums tracking-tight font-heading group-hover:scale-105 transition-transform">
                {courses.length}
              </span>
              <p className="text-xs text-[#111111] font-heading font-bold uppercase tracking-wider mt-2">Courses &amp; Internship Tracks</p>
              <p className="text-[11px] text-[#777777] font-mono mt-0.5">
                Across {new Set(courses.map(c => c.category).filter(Boolean)).size} Tech Domains
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: 0.24 }}
              className="p-6 rounded-3xl bg-white border border-black/[0.08] hover:border-black/30 hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.08)] transition-all group"
            >
              <span className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#111111] block tabular-nums tracking-tight font-heading group-hover:scale-105 transition-transform">
                <AnimatedCounter value="100%" />
              </span>
              <p className="text-xs text-[#111111] font-heading font-bold uppercase tracking-wider mt-2">Placement Assistance</p>
              <p className="text-[11px] text-[#777777] font-mono mt-0.5">Resume ATS + 1-on-1 Mock Drives</p>
            </motion.div>

          </div>

          {/* Academic Accreditations & Industry Standards */}
          <div className="pt-6 border-t border-black/[0.08] flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs text-[#666666] font-mono uppercase tracking-wider">
            {[
              { icon: Shield, text: 'VGM Soft Tech Enterprise Division' },
              { icon: GraduationCap, text: 'Official Stamped Relieving Letter' },
              { icon: MapPin, text: 'Saibaba Colony Tech Hub, Coimbatore' },
            ].map((acc, idx) => {
              const Icon = acc.icon;
              return (
                <motion.div
                  key={acc.text}
                  initial={{ opacity: 0, y: 16, scale: 0.94 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.55, delay: idx * 0.07, ease: LUSION_EASE }}
                  whileHover={{ y: -3, scale: 1.03 }}
                  className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-black/[0.06] hover:border-[#1E9E54]/40 shadow-2xs transition-colors"
                >
                  <Icon className="w-4 h-4 text-[#1E9E54]" />
                  <span>{acc.text}</span>
                </motion.div>
              );
            })}
          </div>

          <LusionCrosshairRow count={5} label="01 // LIVE TELEMETRY" className="pt-4" />

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 3. SECTION: THE LIVE SOFTWARE HOUSE INTERNSHIP MODEL         */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section id="home-reel" className="relative z-10 py-24 sm:py-32 px-4 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto space-y-16">

          {/* Section Header */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-3">
              <LusionRevealBlock variant="left">
                <div className="font-mono text-xs text-[#1E9E54] uppercase tracking-[0.25em] font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#1E9E54] animate-pulse" />
                  <span>[02 // REAL-WORLD INTERNSHIP DYNAMICS]</span>
                </div>
              </LusionRevealBlock>

              <CinematicTextReveal
                text="Not Just Classes."
                tag="h2"
                className="text-4xl sm:text-6xl font-black text-[#111111] leading-[0.95] tracking-[-0.04em] font-heading"
              />
              <CinematicTextReveal
                text="A Working Software House."
                tag="h2"
                delay={0.12}
                className="text-4xl sm:text-6xl font-black text-gradient-green leading-[0.95] tracking-[-0.04em] font-heading"
              />
            </div>

            <div className="lg:col-span-7 space-y-6 lg:pl-6">
              <LusionMaskLine delay={0.1}>
                <p className="text-base sm:text-xl text-[#555555] font-light leading-relaxed">
                  Traditional training institutes teach outdated syntax on dummy calculator apps. At VGM Skill Hub, you are onboarded as an engineering intern inside an active IT product firm in Coimbatore. You write production pull requests, handle Git reviews, benchmark response times, and ship code directly to live clients.
                </p>
              </LusionMaskLine>

              <LusionRevealBlock variant="rise" delay={0.18} className="flex flex-wrap items-center gap-4">
                <LusionMagnetic strength={8}>
                  <Link to="/courses" className="lusion-cta-btn">
                    <span className="cta-dot" />
                    <span className="cta-text">Explore All 6 Internship Tracks</span>
                    <span className="cta-arrow">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </Link>
                </LusionMagnetic>

                <LusionMagnetic strength={7}>
                  <Link
                    to="/student-portal"
                    className="px-5 py-3 rounded-full bg-white hover:bg-slate-50 border border-black/10 hover:border-[#1E9E54]/40 text-xs font-mono font-bold uppercase tracking-wider text-[#111111] flex items-center gap-2 transition-all shadow-2xs"
                  >
                    <Award className="w-4 h-4 text-[#1E9E54]" />
                    <span>Verify Certificate &amp; Enrollment</span>
                  </Link>
                </LusionMagnetic>
              </LusionRevealBlock>
            </div>
          </div>

          {/* Interactive Daily Internship Routine Simulator */}
          <LusionRevealBlock variant="scale" className="rounded-[32px] border border-black/[0.08] bg-[#F8FAFC] p-6 sm:p-10 shadow-xs space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-black/[0.08]">
              <div>
                <LusionMaskLine>
                  <span className="text-xs font-mono font-bold uppercase text-[#1E9E54] tracking-widest block">
                    A DAY IN THE LIFE OF AN INTERN
                  </span>
                </LusionMaskLine>
                <CinematicTextReveal
                  text="Daily Engineering Sprint Cadence"
                  tag="h3"
                  className="text-2xl font-black text-[#111111] font-heading mt-1"
                />
              </div>
              <LusionMaskLine delay={0.1}>
                <p className="text-xs text-[#666666] font-mono max-w-sm">
                  Click any phase below to inspect the real developer routine practiced inside our developer pods.
                </p>
              </LusionMaskLine>
            </div>

            {/* Interactive Timeline Tabs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {INTERNSHIP_ROUTINE.map((item, idx) => {
                const isSelected = activeRoutineIndex === idx;
                const IconComponent = item.icon;
                return (
                  <motion.button
                    key={idx}
                    type="button"
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: idx * 0.06, ease: LUSION_EASE }}
                    whileHover={{ y: -3, scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveRoutineIndex(idx)}
                    className={`p-4 rounded-2xl text-left border transition-colors cursor-pointer relative overflow-hidden ${isSelected
                        ? 'bg-white border-[#1E9E54] shadow-md ring-1 ring-[#1E9E54]/20'
                        : 'bg-white/60 border-black/[0.06] hover:bg-white hover:border-black/20'
                      }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-mono font-bold text-[#888888]">
                        {item.time}
                      </span>
                      <IconComponent
                        className={`w-4 h-4 transition-transform duration-300 ${isSelected ? 'text-[#1E9E54] scale-110' : 'text-slate-400'}`}
                      />
                    </div>
                    <p className={`text-xs font-bold leading-snug ${isSelected ? 'text-[#111111]' : 'text-slate-600'}`}>
                      {item.title}
                    </p>
                    <span className={`mt-2 inline-block text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${isSelected ? 'bg-emerald-50 text-[#14723B]' : 'bg-slate-100 text-slate-500'
                      }`}>
                      {item.phase}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Selected Phase Detail Showcase */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeRoutineIndex}
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.38, ease: LUSION_EASE }}
                className="p-6 sm:p-8 rounded-2xl bg-white border border-black/[0.08] shadow-xs grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
              >
                <div className="md:col-span-8 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-emerald-50 text-[#14723B] border border-emerald-200">
                      {INTERNSHIP_ROUTINE[activeRoutineIndex].tag}
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Scheduled: {INTERNSHIP_ROUTINE[activeRoutineIndex].time} IST
                    </span>
                  </div>
                  <h4 className="text-2xl font-black font-heading text-[#111111]">
                    {INTERNSHIP_ROUTINE[activeRoutineIndex].title}
                  </h4>
                  <p className="text-sm text-[#555555] leading-relaxed">
                    {INTERNSHIP_ROUTINE[activeRoutineIndex].desc}
                  </p>
                </div>

                <div className="md:col-span-4 p-5 rounded-2xl bg-[#F8FAFC] border border-black/[0.06] space-y-2">
                  <span className="text-[10px] font-mono uppercase font-bold text-[#1E9E54] block tracking-wider">
                    TICKET DELIVERABLE
                  </span>
                  <p className="text-xs font-bold font-mono text-[#111111] leading-relaxed">
                    {INTERNSHIP_ROUTINE[activeRoutineIndex].deliverable}
                  </p>
                  <div className="pt-2 flex items-center gap-2 text-[11px] text-[#1E9E54] font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Verified in Student Portal</span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

          </LusionRevealBlock>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 4. SECTION: PRODUCTION TRACKS SHOWCASE (#home-featured)      */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section
        id="home-featured"
        className="relative z-10 py-20 sm:py-28 px-4 sm:px-8 lg:px-12 bg-gradient-to-br from-[#F7FAF7] via-[#F1F6F2] to-[#E2EFE6] border-y border-black/[0.06] overflow-hidden"
      >
        {/* Subtle ambient sage glow */}
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-[420px] h-[420px] rounded-full bg-[#43C170]/15 blur-3xl" />

        <div className="max-w-7xl mx-auto space-y-12 relative">
          <LusionCrosshairRow count={5} label="03 // FEATURED ENGINEERING WORK" />

          {/* Section Header (2-column matching reference) */}
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
            <div className="space-y-3 lg:max-w-xl">
              <LusionRevealBlock variant="left">
                <div className="font-mono text-xs text-[#1E9E54] uppercase tracking-[0.25em] font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#1E9E54] animate-pulse" />
                  <span>[03 // VERIFIED CURRICULUM TRACKS]</span>
                </div>
              </LusionRevealBlock>
              <CinematicTextReveal
                text="The 2026 Engineering Tracks"
                tag="h2"
                className="text-4xl sm:text-5xl lg:text-6xl font-black text-[#163020] tracking-[-0.03em] font-heading leading-[1.06]"
              />
            </div>

            <div className="lg:max-w-md space-y-4">
              <p className="text-sm sm:text-base text-[#4A5D52] leading-relaxed">
                Every course is built around live client codebases, 1-on-1 code reviews, and verifiable experience letters for your career.
              </p>
              <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white border border-black/[0.06] shadow-xs">
                <span className="px-2.5 py-1 rounded-full bg-[#163A24] text-white text-xs font-bold font-mono">
                  {courses.length}+
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#163020]">
                  Verified Courses Across {trackCategories.length} Tracks
                </span>
              </div>
            </div>
          </div>

          {/* 3-Card Center-Focused Carousel */}
          {trackCategories.length > 0 && (
            <div
              className="relative pt-4"
              onMouseEnter={() => setIsTrackCarouselPaused(true)}
              onMouseLeave={() => setIsTrackCarouselPaused(false)}
            >
              {/* Left / Right Floating Arrow Controls */}
              {trackCategories.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTrackIndex(prevTrackIndex)}
                    aria-label="Previous engineering track"
                    className="hidden md:flex absolute -left-2 lg:-left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white border border-black/[0.06] shadow-md items-center justify-center text-[#163020] hover:bg-[#163A24] hover:text-white transition-all cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTrackIndex(nextTrackIndex)}
                    aria-label="Next engineering track"
                    className="hidden md:flex absolute -right-2 lg:-right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white border border-black/[0.06] shadow-md items-center justify-center text-[#163020] hover:bg-[#163A24] hover:text-white transition-all cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}

              {/* 3-Card Grid: Left (prev), Center (active), Right (next) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center px-0 md:px-6">
                {[prevTrackIndex, safeTrackIndex, nextTrackIndex].map((tIdx, slot) => {
                  const track = trackCategories[tIdx];
                  if (!track) return null;
                  const isCenter = slot === 1;
                  const lowerName = track.name.toLowerCase();

                  const renderIllustration = () => {
                    if (lowerName.includes('ai')) {
                      // Chat / Prompt bubbles illustration
                      return (
                        <div className="relative h-44 flex flex-col justify-center gap-3 px-2">
                          <div className="w-[72%] rounded-2xl bg-white p-3.5 shadow-2xs space-y-2 self-start">
                            <div className="h-2 w-24 rounded-full bg-[#DCE6DF]" />
                            <div className="h-2 w-32 rounded-full bg-[#E8EFEA]" />
                          </div>
                          <div className="w-[78%] rounded-2xl bg-[#183121] p-3.5 shadow-sm space-y-2 self-end">
                            <div className="h-2 w-28 rounded-full bg-[#4A6855]" />
                            <div className="h-2 w-36 rounded-full bg-[#3A5644]" />
                            <div className="h-2 w-20 rounded-full bg-[#3A5644]" />
                          </div>
                          <div className="absolute bottom-2 left-2 px-3 py-1.5 rounded-full bg-white shadow-sm border border-black/[0.04] flex items-center gap-1.5 text-[11px] font-bold text-[#163020]">
                            <Check className="w-3 h-3 text-[#1E9E54]" />
                            <span>{track.courses.length} AI Tracks</span>
                          </div>
                        </div>
                      );
                    }
                    if (lowerName.includes('web')) {
                      // 6-Week Calendar / Sprint Grid illustration
                      return (
                        <div className="relative h-44 flex items-center justify-center px-1">
                          <div className="w-full rounded-2xl bg-white p-4 shadow-2xs space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="h-2 w-20 rounded-full bg-[#4D6355]" />
                              <span className="px-2.5 py-0.5 rounded-full bg-[#EEF3EF] text-[10px] font-semibold text-[#3B5243]">
                                6 Weeks
                              </span>
                            </div>
                            <div className="grid grid-cols-7 gap-1.5">
                              {Array.from({ length: 21 }).map((_, cellIdx) => (
                                <div
                                  key={cellIdx}
                                  className={`h-4 rounded-[4px] ${
                                    cellIdx === 9
                                      ? 'bg-[#7AD644]'
                                      : 'bg-[#F0F4F1] border border-[#E2EAE4]'
                                  }`}
                                />
                              ))}
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#E8EFEA] overflow-hidden">
                              <div className="h-full w-2/5 rounded-full bg-[#183121]" />
                            </div>
                          </div>
                        </div>
                      );
                    }
                    if (lowerName.includes('mobile')) {
                      // App / Profile Card with floating top-right pill
                      return (
                        <div className="relative h-44 flex items-center justify-center px-2 pt-2">
                          <div className="w-full rounded-2xl bg-white p-4 shadow-2xs space-y-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-[#183121] text-white flex items-center justify-center shrink-0">
                                <Briefcase className="w-4 h-4" />
                              </div>
                              <div className="space-y-1.5 flex-1">
                                <div className="h-2 w-28 rounded-full bg-[#3A5343]" />
                                <div className="h-1.5 w-20 rounded-full bg-[#DCE6DF]" />
                              </div>
                            </div>
                            <div className="space-y-2 pt-1">
                              {track.sampleTitles.slice(0, 3).map((t) => (
                                <div key={t} className="flex items-center gap-2">
                                  <Check className="w-3 h-3 text-[#1E9E54] shrink-0" />
                                  <div className="h-1.5 flex-1 rounded-full bg-[#E6EDE8]" />
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="absolute top-1 right-1 px-3 py-1 rounded-full bg-white shadow-sm border border-black/[0.05] flex items-center gap-1.5 text-[11px] font-semibold text-[#163020]">
                            <Briefcase className="w-3 h-3 text-[#163020]" />
                            <span>App Ready</span>
                          </div>
                        </div>
                      );
                    }
                    // UI/UX & Digital Skills card with 5-star badge
                    return (
                      <div className="relative h-44 flex flex-col justify-center items-center px-2 pt-2 gap-3">
                        <div className="w-full rounded-2xl bg-white p-4 shadow-2xs space-y-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-[#183121] text-white flex items-center justify-center shrink-0">
                              <Sparkles className="w-4 h-4" />
                            </div>
                            <div className="space-y-1.5 flex-1">
                              <div className="h-2 w-24 rounded-full bg-[#3A5343]" />
                              <div className="h-1.5 w-16 rounded-full bg-[#DCE6DF]" />
                            </div>
                          </div>
                          <div className="flex justify-center">
                            <span className="px-3 py-1 rounded-full bg-[#EEF3EF] text-[10px] font-semibold text-[#3B5243]">
                              {track.courses.length} Live Courses
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-8 h-2.5 rounded-sm bg-white/90" />
                          <span className="w-8 h-2.5 rounded-sm bg-white/90" />
                          <span className="w-8 h-2.5 rounded-sm bg-white/90" />
                        </div>
                        <div className="absolute top-1 right-2 px-2.5 py-1 rounded-full bg-white shadow-sm border border-black/[0.04] flex items-center gap-0.5 text-[#F59E0B] text-[10px]">
                          ★★★★★
                        </div>
                      </div>
                    );
                  };

                  return (
                    <motion.div
                      key={`${track.name}-${slot}`}
                      layout
                      transition={{ duration: 0.35, ease: LUSION_EASE }}
                      onClick={() => {
                        if (!isCenter) setActiveTrackIndex(tIdx);
                      }}
                      className={`relative rounded-[28px] transition-all duration-300 ${
                        isCenter
                          ? 'bg-white p-5 sm:p-7 shadow-[0_24px_60px_-15px_rgba(22,58,36,0.14)] scale-100 z-10'
                          : 'hidden md:block bg-[#F7FAF7]/85 hover:bg-white p-5 shadow-2xs scale-[0.94] opacity-90 hover:opacity-100 cursor-pointer'
                      }`}
                    >
                      {/* Top Illustration Box */}
                      <div className="rounded-2xl bg-[#EEF3EF] p-3.5 sm:p-4 mb-6">
                        {renderIllustration()}
                      </div>

                      {/* Centered Title, Description & Underlined CTA (Active Only) */}
                      <div className="text-center space-y-2.5 px-1 pb-1">
                        <h3 className={`font-bold font-heading tracking-tight ${isCenter ? 'text-xl sm:text-2xl text-[#163020]' : 'text-lg sm:text-xl text-[#4D6055]'}`}>
                          {track.name}
                        </h3>
                        <p className={`text-xs sm:text-sm leading-relaxed line-clamp-2 ${isCenter ? 'text-[#5E7065]' : 'text-[#7A8C81]'}`}>
                          Includes {track.sampleTitles.join(', ')}{track.courses.length > 3 ? ` & ${track.courses.length - 3} more` : ''}.
                        </p>

                        {isCenter && (
                          <div className="pt-2">
                            <Link
                              to={`/courses?category=${encodeURIComponent(track.name)}`}
                              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#163020] border-b-2 border-[#163A24] pb-0.5 hover:text-[#1E9E54] hover:border-[#1E9E54] transition-colors"
                            >
                              <span>Explore {track.courses.length} Courses</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Mobile Prev/Next + Bottom Pagination Dots + Pause/Play */}
              <div className="flex items-center justify-center gap-3 pt-8">
                {trackCategories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setActiveTrackIndex(prevTrackIndex)}
                    aria-label="Previous track"
                    className="md:hidden w-8 h-8 rounded-full bg-white border border-black/[0.08] shadow-xs flex items-center justify-center text-[#163020]"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}

                <div className="flex items-center gap-2">
                  {trackCategories.map((t, idx) => {
                    const isActive = idx === safeTrackIndex;
                    return (
                      <button
                        key={t.name}
                        type="button"
                        onClick={() => setActiveTrackIndex(idx)}
                        aria-label={`View ${t.name}`}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          isActive ? 'w-7 bg-[#163A24]' : 'w-2 bg-[#CBD5CD] hover:bg-[#9FB2A4]'
                        }`}
                      />
                    );
                  })}
                </div>

                {trackCategories.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsTrackCarouselPaused(p => !p)}
                      aria-label={isTrackCarouselPaused ? 'Play carousel' : 'Pause carousel'}
                      title={isTrackCarouselPaused ? 'Play' : 'Pause'}
                      className="w-8 h-8 rounded-full bg-white border border-black/[0.08] shadow-xs flex items-center justify-center text-[#163020] hover:bg-[#163A24] hover:text-white transition-colors cursor-pointer"
                    >
                      {isTrackCarouselPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTrackIndex(nextTrackIndex)}
                      aria-label="Next track"
                      className="md:hidden w-8 h-8 rounded-full bg-white border border-black/[0.08] shadow-xs flex items-center justify-center text-[#163020]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Bottom All Tracks Magnetic Lusion CTA */}
          <div className="pt-2 text-center">
            <LusionMagnetic strength={10}>
              <Link to="/courses" className="lusion-cta-btn">
                <span className="cta-dot" />
                <span className="cta-text">Explore All {courses.length} Tracks</span>
                <span className="cta-arrow">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </Link>
            </LusionMagnetic>
          </div>

          <LusionCrosshairRow count={5} />
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 5. SECTION: ACADEMIC & INTERNSHIP MANIFESTO                  */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section id="home-goal" className="relative z-10 py-24 sm:py-32 px-4 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto space-y-16">

          <LusionRevealBlock variant="left">
            <div className="font-mono text-xs text-[#1E9E54] uppercase tracking-[0.25em] font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#1E9E54] animate-pulse" />
              <span>[04 // THE ENGINEERING MANIFESTO]</span>
            </div>
          </LusionRevealBlock>

          <CinematicTextReveal
            text="Where College Knowledge Becomes Production Mastery"
            tag="h2"
            className="text-4xl sm:text-6xl lg:text-7xl font-black text-[#111111] tracking-[-0.04em] leading-[0.95] max-w-5xl font-heading"
          />

          {/* Comparison Table: Rote Classroom vs VGM Soft Tech Internship */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Outdated Traditional Approach */}
            <LusionRevealBlock variant="left" className="p-8 rounded-3xl bg-slate-50 border border-slate-200/80 space-y-4">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 block">
                TRADITIONAL TRAINING INSTITUTES
              </span>
              <h4 className="text-xl font-bold font-heading text-slate-700">
                Outdated Syllabi &amp; Dummy Exercises
              </h4>
              <ul className="space-y-3 text-sm text-slate-600 font-light">
                {[
                  'Memorizing textbook theory without writing commercial software',
                  'Toy projects (to-do lists, calculators) that fail tech interviews',
                  'Zero code review; nobody inspects your architecture or Git commits',
                  'Generic participation paper with no industry validation',
                ].map((pt, idx) => (
                  <motion.li
                    key={idx}
                    initial={{ opacity: 0, x: -16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: idx * 0.08, ease: LUSION_EASE }}
                    className="flex items-start gap-2"
                  >
                    <span className="text-red-500 font-bold shrink-0">✕</span>
                    <span>{pt}</span>
                  </motion.li>
                ))}
              </ul>
            </LusionRevealBlock>

            {/* VGM Soft Tech Software House Approach */}
            <LusionRevealBlock variant="right" delay={0.08} className="p-8 rounded-3xl bg-white border-2 border-emerald-500/30 shadow-[0_20px_50px_-12px_rgba(30,158,84,0.12)] space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none animate-orb" />
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#14723B]">
                  VGM SOFT TECH INTERNSHIP
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-50 text-[#1E9E54] border border-emerald-200 animate-pulse">
                  Active Pods
                </span>
              </div>
              <h4 className="text-xl font-bold font-heading text-[#111111]">
                Live Client Codebases &amp; Stamped Experience
              </h4>
              <ul className="space-y-3 text-sm text-[#444444] font-medium">
                {[
                  'Pull Requests merged directly into production VGM client repositories',
                  'Real LLM integrations: Gemini 1.5 streaming, vector search & APIs',
                  '1-on-1 code reviews with Senior Architects on every single sprint',
                  'Official Stamped Relieving Experience Letter & Verifiable Credential',
                ].map((pt, idx) => (
                  <motion.li
                    key={idx}
                    initial={{ opacity: 0, x: 16 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: 0.08 + idx * 0.08, ease: LUSION_EASE }}
                    className="flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#1E9E54] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </motion.li>
                ))}
              </ul>
            </LusionRevealBlock>
          </div>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 6. SECTION: 4-STAGE INTERNSHIP ROADMAP                       */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="relative z-10 py-24 sm:py-32 px-4 sm:px-8 lg:px-12 bg-[#F8FAFC] border-y border-black/[0.08]">
        <div className="max-w-7xl mx-auto space-y-12">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-black/[0.08]">
            <div className="space-y-2">
              <span className="font-mono text-xs text-[#1E9E54] uppercase tracking-[0.25em] font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1E9E54]" />
                <span>[05 // CURRICULUM ARCHITECTURE]</span>
              </span>
              <CinematicTextReveal
                text="The 4-Stage Learning-To-Placement Pipeline"
                tag="h2"
                className="text-3xl sm:text-5xl font-black text-[#111111] tracking-tight font-heading"
              />
            </div>
            <p className="text-xs sm:text-sm text-[#666666] font-mono max-w-sm uppercase">
              From foundational scaffolding to live sprint PRs, staff audits, and placement drives.
            </p>
          </div>

          {/* 4 Stacking Milestone Cards */}
          <CinematicCardStack topOffset={110} stackOffset={24}>

            {/* Stage 1 */}
            <CinematicCard index={1} badge="Weeks 1–2" className="bg-white shadow-md">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8 space-y-2">
                  <h3 className="font-heading font-black text-2xl sm:text-3xl text-[#111111]">
                    Tooling &amp; Enterprise Architecture Scaffolding
                  </h3>
                  <p className="text-sm text-[#666666] leading-relaxed">
                    Set up professional developer workstations, Git branch hygiene, CI/CD linters, and clean layered architecture patterns. Scaffold commercial code repositories properly from day one.
                  </p>
                </div>
                <div className="md:col-span-4 bg-[#F8FAFC] p-4 rounded-2xl border border-black/[0.06] font-mono text-xs space-y-1">
                  <span className="text-[#1E9E54] font-bold block uppercase tracking-wider">MILESTONE DELIVERABLE:</span>
                  <span className="text-[#333333] font-semibold">Clean Git Scaffold &amp; Repository Setup</span>
                </div>
              </div>
            </CinematicCard>

            {/* Stage 2 */}
            <CinematicCard index={2} badge="Weeks 3–6" className="bg-white shadow-md">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8 space-y-2">
                  <h3 className="font-heading font-black text-2xl sm:text-3xl text-[#111111]">
                    Live Client Sprint Implementation
                  </h3>
                  <p className="text-sm text-[#666666] leading-relaxed">
                    Implement real software feature tickets for active VGM client applications. Integrate streaming Gemini AI models, state management, and real-time backend databases.
                  </p>
                </div>
                <div className="md:col-span-4 bg-[#F8FAFC] p-4 rounded-2xl border border-black/[0.06] font-mono text-xs space-y-1">
                  <span className="text-[#1E9E54] font-bold block uppercase tracking-wider">MILESTONE DELIVERABLE:</span>
                  <span className="text-[#333333] font-semibold">Production Pull Requests Merged to Staging</span>
                </div>
              </div>
            </CinematicCard>

            {/* Stage 3 */}
            <CinematicCard index={3} badge="Weeks 7–9" className="bg-white shadow-md">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8 space-y-2">
                  <h3 className="font-heading font-black text-2xl sm:text-3xl text-[#111111]">
                    Senior Staff Code Audits &amp; Optimisation
                  </h3>
                  <p className="text-sm text-[#666666] leading-relaxed">
                    Participate in rigorous 1-on-1 code reviews with Lead Engineers. Profile CPU, eliminate memory leaks, harden SQL queries, and implement zero-defect automated testing.
                  </p>
                </div>
                <div className="md:col-span-4 bg-[#F8FAFC] p-4 rounded-2xl border border-black/[0.06] font-mono text-xs space-y-1">
                  <span className="text-[#1E9E54] font-bold block uppercase tracking-wider">MILESTONE DELIVERABLE:</span>
                  <span className="text-[#333333] font-semibold">Staff-Audited Live Deployed Application</span>
                </div>
              </div>
            </CinematicCard>

            {/* Stage 4 */}
            <CinematicCard index={4} badge="Weeks 10–12" highlight className="shadow-xl">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8 space-y-2">
                  <h3 className="font-heading font-black text-2xl sm:text-3xl text-[#111111]">
                    Placement Bootcamp &amp; Direct Hiring Drives
                  </h3>
                  <p className="text-sm text-[#666666] leading-relaxed">
                    Undergo technical system design mock interviews, ATS resume optimization, and direct hiring calls with our 450+ enterprise partner network across Bangalore, Chennai, and Coimbatore.
                  </p>
                </div>
                <div className="md:col-span-4 bg-emerald-50/90 p-4 rounded-2xl border border-emerald-500/30 font-mono text-xs space-y-1">
                  <span className="text-emerald-700 font-bold block uppercase tracking-wider">FINAL OUTCOME:</span>
                  <span className="text-emerald-950 font-bold">Tech Job Offer + Stamped Experience Letter</span>
                </div>
              </div>
            </CinematicCard>

          </CinematicCardStack>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 7. SECTION: INTERACTIVE IDE & SPRINT TEST SIMULATOR          */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="relative z-10 py-24 sm:py-32 px-4 sm:px-8 lg:px-12 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">

          {/* Left Context */}
          <div className="lg:col-span-5 space-y-6">
            <LusionRevealBlock variant="left">
              <span className="font-mono text-xs text-[#1E9E54] uppercase tracking-[0.25em] font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1E9E54] animate-pulse" />
                <span>[06 // INTERACTIVE LAB WORKSTATION]</span>
              </span>
            </LusionRevealBlock>

            <CinematicTextReveal
              text="Write Production Code, Not Toy Scripts"
              tag="h2"
              className="text-3xl sm:text-5xl font-black text-[#111111] tracking-tight font-heading leading-tight"
            />

            <LusionMaskLine delay={0.1}>
              <p className="text-sm sm:text-base text-[#555555] leading-relaxed font-light">
                Explore the actual source code written inside our developer pods. Switch between Flutter AI streaming, Git agile sprint workflows, and backend API controllers — and click the live test runner to simulate a sprint validation.
              </p>
            </LusionMaskLine>

            <div className="space-y-3 font-mono text-xs text-[#444444]">
              {[
                'Pull Request Standards & Mandatory Code Reviews',
                'Google Gemini 1.5 Streaming & OpenAI API Integrations',
                'Live PostgreSQL & Supabase Cloud Database Workflows',
              ].map((line, i) => (
                <motion.div
                  key={line}
                  initial={{ opacity: 0, x: -18 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.5, delay: i * 0.08, ease: LUSION_EASE }}
                  className="flex items-center gap-3"
                >
                  <Check className="w-4 h-4 text-[#1E9E54] shrink-0" />
                  <span>{line}</span>
                </motion.div>
              ))}
            </div>

            <div className="pt-2 flex items-center gap-4">
              <LusionMagnetic strength={8}>
                <button
                  type="button"
                  onClick={handleRunSprintTests}
                  disabled={testState === 'running'}
                  className="px-6 py-3.5 rounded-full bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>{testState === 'running' ? 'Running Automated Tests...' : '▶ Run Sprint Tests'}</span>
                </button>
              </LusionMagnetic>

              {testState !== 'idle' && (
                <LusionMagnetic strength={6}>
                  <button
                    type="button"
                    onClick={handleResetTest}
                    className="p-3 rounded-full border border-slate-300 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                    title="Reset test output"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </LusionMagnetic>
              )}
            </div>
          </div>

          {/* Right Interactive Developer Studio IDE */}
          <LusionRevealBlock variant="scale" className="lg:col-span-7">
            <div className="rounded-3xl border border-slate-800 bg-[#0F172A] text-white overflow-hidden shadow-2xl">

              {/* Window Header */}
              <div className="flex items-center justify-between px-5 py-4 bg-slate-900/90 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500/90" />
                  <span className="w-3 h-3 rounded-full bg-amber-500/90" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/90" />
                  <span className="text-[11px] font-mono text-slate-400 pl-3 hidden sm:inline-block">
                    vgm-intern-workspace
                  </span>
                </div>

                {/* Source File Tabs */}
                <div className="flex gap-1.5 overflow-x-auto">
                  {([
                    { id: 'flutter', label: 'gemini_service.dart' },
                    { id: 'git', label: 'pr_workflow.sh' },
                    { id: 'backend', label: 'enrollment.ts' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveCodeTab(tab.id)}
                      className={`relative px-3 py-1 text-xs rounded-lg font-mono transition-colors cursor-pointer ${activeCodeTab === tab.id
                          ? 'text-emerald-400 font-bold'
                          : 'text-slate-400 hover:text-white'
                        }`}
                    >
                      {activeCodeTab === tab.id && (
                        <motion.span
                          layoutId="ide-tab-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 bg-emerald-500/20 border border-emerald-500/30 rounded-lg"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Code Display Area */}
              <AnimatePresence mode="wait">
                <motion.pre
                  key={activeCodeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: LUSION_EASE }}
                  className="p-6 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed max-h-[340px]"
                >
                  <code>
                    {activeCodeTab === 'flutter' && flutterCode}
                    {activeCodeTab === 'git' && gitCode}
                    {activeCodeTab === 'backend' && backendCode}
                  </code>
                </motion.pre>
              </AnimatePresence>

              {/* Terminal Test Runner Output Drawer */}
              {testLogs.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="p-5 bg-black/90 border-t border-slate-800 font-mono text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between text-slate-400 pb-2 border-b border-slate-800 text-[11px]">
                    <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                      <Terminal className="w-3.5 h-3.5" />
                      <span>TERMINAL CONSOLE</span>
                    </span>
                    <span>Sprint Test Suite</span>
                  </div>
                  {testLogs.map((log, lIdx) => (
                    <motion.p
                      key={lIdx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25 }}
                      className={`leading-tight ${log.startsWith('✓')
                          ? 'text-emerald-400 font-semibold'
                          : log.startsWith('STATUS')
                            ? 'text-emerald-300 font-bold pt-1'
                            : 'text-slate-300'
                        }`}
                    >
                      {log}
                    </motion.p>
                  ))}
                </motion.div>
              )}

            </div>
          </LusionRevealBlock>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 8. SECTION: VERIFIABLE EXPERIENCE LETTER & CERTIFICATE       */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="relative z-10 py-24 sm:py-32 px-4 sm:px-8 lg:px-12 bg-[#F8FAFC] border-y border-black/[0.08] overflow-hidden">
        <div className="max-w-7xl mx-auto space-y-16">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-black/[0.08]">
            <div className="space-y-2">
              <LusionRevealBlock variant="left">
                <span className="font-mono text-xs text-[#1E9E54] uppercase tracking-[0.25em] font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#1E9E54] animate-pulse" />
                  <span>[07 // VERIFIED ACADEMIC CREDENTIALS]</span>
                </span>
              </LusionRevealBlock>
              <CinematicTextReveal
                text="Graduate with Verifiable Industry Proof"
                tag="h2"
                className="text-3xl sm:text-5xl font-black text-[#111111] tracking-tight font-heading"
              />
            </div>
            <LusionMaskLine delay={0.1}>
              <p className="text-xs sm:text-sm text-[#666666] font-mono max-w-sm uppercase">
                Official VGM Soft Tech Experience Letters, ISO Stamped Certificates, and public verification links.
              </p>
            </LusionMaskLine>
          </div>

          {/* Interactive Credential Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">

            {/* Left Controls */}
            <div className="lg:col-span-5 space-y-4">
              <div className="space-y-2">
                <CinematicTextReveal
                  text="Real Corporate Documents That Employers Trust"
                  tag="h3"
                  className="text-2xl font-black text-[#111111] font-heading"
                />
                <LusionMaskLine delay={0.08}>
                  <p className="text-sm text-[#555555] font-light leading-relaxed">
                    Companies don't hire generic tutorial watchers. They hire verified developers with demonstrable production experience. Every student completing the Builder or Professional track receives physical and digital corporate credentials.
                  </p>
                </LusionMaskLine>
              </div>

              <div className="space-y-2.5 pt-2">
                {([
                  {
                    id: 'letter',
                    title: '1. Official Stamped Experience Letter',
                    desc: 'Issued on official VGM Soft Tech letterhead with CIN registration and Director of Academic Engineering seal.',
                    icon: Award,
                  },
                  {
                    id: 'certificate',
                    title: '2. Verifiable Digital Certificate (QR Linked)',
                    desc: 'Instant public verification at skillhub.vgmsofttech.com/student-portal with unique enrollment ID.',
                    icon: ShieldCheck,
                  },
                  {
                    id: 'github',
                    title: '3. Live Client Project GitHub Contributions',
                    desc: 'Merged pull requests and green commit heatmap that interviewers can inspect during technical interviews.',
                    icon: GitBranch,
                  },
                ] as const).map((tab, idx) => {
                  const Icon = tab.icon;
                  const active = activeDeliverableTab === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      type="button"
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{ duration: 0.5, delay: idx * 0.08, ease: LUSION_EASE }}
                      whileHover={{ x: 4, scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => setActiveDeliverableTab(tab.id)}
                      className={`w-full p-4 rounded-2xl text-left border transition-all cursor-pointer ${active
                          ? 'bg-white border-[#1E9E54] shadow-md ring-1 ring-[#1E9E54]/20'
                          : 'bg-white/60 border-black/[0.06] hover:bg-white hover:border-black/15'
                        }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#111111]">
                          {tab.title}
                        </span>
                        <Icon className={`w-4 h-4 transition-transform duration-300 ${active ? 'text-[#1E9E54] scale-110' : 'text-slate-400'}`} />
                      </div>
                      <p className="text-xs text-[#666666] mt-1 font-light">
                        {tab.desc}
                      </p>
                    </motion.button>
                  );
                })}
              </div>

              <div className="pt-2">
                <LusionMagnetic strength={6}>
                  <Link
                    to="/student-portal"
                    className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#1E9E54] hover:text-[#14723B] group"
                  >
                    <span>Test Live Credential Verification Search</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </LusionMagnetic>
              </div>
            </div>

            {/* Right Document Visualizer */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDeliverableTab}
                  initial={{ opacity: 0, scale: 0.96, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -10 }}
                  transition={{ duration: 0.42, ease: LUSION_EASE }}
                  className="p-8 rounded-3xl bg-white border border-black/[0.1] shadow-2xl relative overflow-hidden"
                >
                  {/* Watermark Logo */}
                  <div className="absolute right-4 bottom-4 w-48 h-48 opacity-[0.03] pointer-events-none">
                    <Shield className="w-full h-full text-black" />
                  </div>

                  {activeDeliverableTab === 'letter' && (
                    <div className="space-y-6 text-[#111111]">
                      <div className="flex items-center justify-between pb-4 border-b border-black/[0.08]">
                        <div>
                          <h4 className="font-heading font-black text-lg text-slate-900">
                            VGM SOFT TECH PRIVATE LIMITED
                          </h4>
                          <p className="text-[10px] font-mono text-slate-500">
                            CIN: U72900TZ2026PTC • Saibaba Colony, Coimbatore, Tamil Nadu
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-50 text-[#14723B] border border-emerald-200">
                          OFFICIAL RELIEVING LETTER
                        </span>
                      </div>

                      <div className="space-y-3 text-xs leading-relaxed text-slate-700">
                        <p className="font-mono text-[11px] text-slate-500">REF: VGM/INT/2026/SDE-0842</p>
                        <p className="font-bold text-slate-900">TO WHOMSOEVER IT MAY CONCERN</p>
                        <p>
                          This is to certify that <strong>Mathan Kumar</strong> has successfully completed an intensive
                          <strong> Software Engineering &amp; AI Mobile App Development Internship</strong> with VGM Soft Tech from
                          <strong> 1st September 2026 to 30th November 2026</strong>.
                        </p>
                        <p>
                          During this tenure, the candidate demonstrated exemplary diligence, working on live client modules,
                          submitting feature pull requests, and implementing streaming generative AI APIs under senior engineering supervision.
                        </p>
                      </div>

                      <div className="pt-6 border-t border-black/[0.08] flex items-center justify-between text-xs">
                        <div className="space-y-0.5">
                          <p className="font-bold text-slate-900">Director of Academic Engineering</p>
                          <p className="text-[10px] font-mono text-slate-500">VGM Soft Tech Academic Division</p>
                        </div>
                        <motion.div
                          initial={{ rotate: -15, scale: 0.85 }}
                          animate={{ rotate: 0, scale: 1 }}
                          transition={{ duration: 0.5, ease: LUSION_EASE }}
                          className="w-16 h-16 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-50/50 flex flex-col items-center justify-center text-center p-1"
                        >
                          <span className="text-[9px] font-mono font-bold text-[#1E9E54]">SEAL</span>
                          <span className="text-[8px] text-slate-400">VGM TECH</span>
                        </motion.div>
                      </div>
                    </div>
                  )}

                  {activeDeliverableTab === 'certificate' && (
                    <div className="space-y-6 text-[#111111]">
                      <div className="flex items-center justify-between pb-4 border-b border-black/[0.08]">
                        <span className="text-xs font-mono font-bold uppercase text-[#1E9E54] tracking-widest">
                          ACADEMIC CREDENTIAL
                        </span>
                        <span className="font-mono text-xs text-slate-400">VGM-2026-CERT-0107</span>
                      </div>

                      <div className="text-center py-4 space-y-2">
                        <p className="text-xs font-mono uppercase text-slate-500 tracking-wider">THIS IS AWARDED TO</p>
                        <h4 className="text-3xl font-black font-heading text-slate-900">Mathan Kumar</h4>
                        <p className="text-xs text-slate-600 max-w-md mx-auto">
                          For demonstrating outstanding distinction (Grade A+) in AI-Powered Mobile App Engineering &amp; Live Client Implementation.
                        </p>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-mono">
                        <span>Verification Link:</span>
                        <span className="text-[#1E9E54] font-bold">skillhub.vgmsofttech.com/student-portal</span>
                      </div>
                    </div>
                  )}

                  {activeDeliverableTab === 'github' && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div className="flex items-center gap-2">
                          <GitBranch className="w-4 h-4 text-emerald-600" />
                          <span className="text-xs font-mono font-bold text-slate-900">
                            vgmsofttech/production-mobile-app
                          </span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800">
                          Merged #42
                        </span>
                      </div>

                      <div className="space-y-2 text-xs font-mono text-slate-700">
                        <p className="text-slate-900 font-bold">PR Title: feat(ai): add streaming speech assistant with Gemini API</p>
                        <p className="text-slate-500">Commits: 8 commits • 14 files changed (+482, -41)</p>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                          <p className="text-[11px] text-emerald-700 font-semibold">✓ Senior Architect Code Review Approved</p>
                          <p className="text-[10px] text-slate-500">"Clean separation of services, zero memory leaks, and passes end-to-end unit tests."</p>
                        </div>
                      </div>
                    </div>
                  )}

                </motion.div>
              </AnimatePresence>
            </div>

          </div>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 9. SECTION: 450+ HIRING PARTNERS MARQUEE                     */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="relative z-10 py-20 bg-[#F8FAFC] border-b border-black/[0.08]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-10">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <span className="font-mono text-xs text-[#1E9E54] uppercase tracking-[0.25em] font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1E9E54]" />
                <span>[08 // DIRECT PLACEMENT RECRUITMENT]</span>
              </span>
              <CinematicTextReveal
                text="Where Our Graduates Build Their Careers"
                tag="h3"
                className="text-3xl sm:text-5xl font-black text-[#111111] tracking-tight mt-2 font-heading"
              />
            </div>
            <Link
              to="/placements"
              className="font-mono text-xs text-[#1E9E54] hover:text-[#111111] flex items-center gap-1.5 transition-colors uppercase tracking-wider font-bold"
            >
              <span>Explore Placement Cell &amp; CTC</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Gliding Infinite Tracks */}
          <div className="relative overflow-hidden py-4">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#F8FAFC] to-transparent z-10" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#F8FAFC] to-transparent z-10" />

            {/* Track 1: Left */}
            <div className="animate-marquee flex items-center gap-4">
              {[...HIRING_PARTNERS, ...HIRING_PARTNERS].map((p, idx) => (
                <div
                  key={`track1-${idx}`}
                  className="px-6 py-4 rounded-2xl bg-white border border-black/[0.06] hover:border-[#1E9E54]/50 flex items-center gap-3 transition-all shrink-0 shadow-xs"
                >
                  <Building2 className="w-4 h-4 text-[#1E9E54]" />
                  <span className="text-xs font-bold text-[#111111]">{p.name}</span>
                  <span className="text-[10px] font-mono text-[#888888] uppercase pl-2 border-l border-black/10">
                    {p.category}
                  </span>
                </div>
              ))}
            </div>

            {/* Track 2: Right */}
            <div className="animate-marquee-reverse flex items-center gap-4 mt-4">
              {[...HIRING_PARTNERS.slice().reverse(), ...HIRING_PARTNERS.slice().reverse()].map((p, idx) => (
                <div
                  key={`track2-${idx}`}
                  className="px-6 py-4 rounded-2xl bg-white border border-black/[0.06] hover:border-[#1E9E54]/50 flex items-center gap-3 transition-all shrink-0 shadow-xs"
                >
                  <Building2 className="w-4 h-4 text-[#1E9E54]" />
                  <span className="text-xs font-bold text-[#111111]">{p.name}</span>
                  <span className="text-[10px] font-mono text-[#888888] uppercase pl-2 border-l border-black/10">
                    {p.category}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 10. SECTION: ALUMNI SUCCESS STORIES & REVIEWS               */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="relative z-10 py-24 sm:py-32 px-4 sm:px-8 lg:px-12">
        <div className="max-w-7xl mx-auto space-y-12">

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-black/[0.08]">
            <div className="space-y-2">
              <span className="font-mono text-xs text-[#1E9E54] uppercase tracking-[0.25em] font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1E9E54]" />
                <span>[09 // ALUMNI &amp; INTERN TESTIMONIALS]</span>
              </span>
              <CinematicTextReveal
                text="Endorsed by 1,450+ Learners Across Tamil Nadu"
                tag="h2"
                className="text-3xl sm:text-5xl font-black text-[#111111] tracking-tight font-heading"
              />
            </div>
            <Link
              to="/placements"
              className="font-mono text-xs text-[#1E9E54] hover:text-[#111111] flex items-center gap-1.5 transition-colors uppercase tracking-wider font-bold"
            >
              <span>View All Placed Interns</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {ALUMNI_STORIES.slice(0, 3).map((story, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
                className="p-7 sm:p-8 rounded-3xl bg-white border border-black/[0.08] hover:border-emerald-500/40 hover:shadow-xl transition-all flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#14723B] px-3 py-1 rounded-full bg-[#1E9E54]/10 border border-[#1E9E54]/20 font-bold">
                      {story.badge}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#D97706] bg-[#D97706]/10 px-2.5 py-1 rounded-md">
                      {story.package}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map(s => (
                      <Star key={s} className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                    ))}
                  </div>

                  <p className="text-sm text-[#555555] italic leading-relaxed">
                    &ldquo;{story.testimonial}&rdquo;
                  </p>
                </div>

                <div className="pt-4 border-t border-black/[0.06] flex items-center gap-3 mt-6">
                  <div className="w-10 h-10 rounded-full bg-[#1E9E54]/10 text-[#14723B] font-bold text-xs flex items-center justify-center shrink-0 border border-[#1E9E54]/30 font-mono">
                    {story.avatarInitials}
                  </div>
                  <div className="overflow-hidden">
                    <h4 className="text-xs font-bold text-[#111111] truncate">{story.name}</h4>
                    <p className="text-[11px] font-semibold text-[#1E9E54] truncate">{story.role} @ {story.company}</p>
                    <p className="text-[10px] text-[#777777] truncate font-mono">{story.college}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 11. SECTION: COIMBATORE CAMPUS SPOTLIGHT                     */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section className="relative z-10 py-16 px-4 sm:px-8 lg:px-12 overflow-hidden">
        <LusionRevealBlock variant="scale" className="max-w-7xl mx-auto rounded-[32px] border border-black/[0.08] bg-[#F8FAFC] p-8 sm:p-12 overflow-hidden shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">

            <div className="lg:col-span-6 space-y-6">
              <LusionRevealBlock variant="left">
                <span className="font-mono text-xs text-[#1E9E54] uppercase tracking-[0.25em] font-bold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#1E9E54] animate-pulse" />
                  <span>[10 // LIVE SOFTWARE LAB CAMPUS]</span>
                </span>
              </LusionRevealBlock>
              <CinematicTextReveal
                text="Train Inside an Active Engineering Hub in Coimbatore"
                tag="h2"
                className="text-3xl sm:text-5xl font-black text-[#111111] tracking-tight leading-tight font-heading"
              />
              <LusionMaskLine delay={0.1}>
                <p className="text-sm sm:text-base text-[#555555] leading-relaxed font-light">
                  Experience software development the way elite product teams work. Our Saibaba Colony campus houses dedicated development pods and direct mentorship with senior staff architects at <strong className="text-[#111111]">VGM Soft Tech</strong>.
                </p>
              </LusionMaskLine>

              <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                {[
                  { title: 'Dedicated Dev Pods', sub: 'Dual monitors & gigabit network' },
                  { title: 'Agile Standup Rooms', sub: 'Weekly sprint audits & demos' },
                  { title: 'Hybrid Studio', sub: 'Live remote session streaming' },
                  { title: 'Interview Pods', sub: '1-on-1 mock technical interviews' },
                ].map((tile, tIdx) => (
                  <motion.div
                    key={tile.title}
                    initial={{ opacity: 0, y: 16, scale: 0.96 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.5, delay: tIdx * 0.07, ease: LUSION_EASE }}
                    whileHover={{ y: -3, borderColor: 'rgba(30,158,84,0.4)' }}
                    className="p-3.5 rounded-xl bg-white border border-black/[0.06] shadow-2xs transition-colors"
                  >
                    <span className="text-[#111111] font-bold block">{tile.title}</span>
                    <span className="text-[#777777] text-[10px]">{tile.sub}</span>
                  </motion.div>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <LusionMagnetic strength={8}>
                  <Link to="/about" className="lusion-cta-btn">
                    <span className="cta-dot" />
                    <span className="cta-text">Visit Coimbatore Campus</span>
                    <span className="cta-arrow">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </Link>
                </LusionMagnetic>
                <LusionMagnetic strength={6}>
                  <a
                    href="https://maps.google.com/maps?q=Saibaba+Colony+Coimbatore+Tamil+Nadu"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs text-[#555555] hover:text-[#111111] flex items-center gap-1.5 uppercase tracking-wider font-bold px-4 py-2 rounded-full border border-black/10 bg-white"
                  >
                    <MapPin className="w-3.5 h-3.5 text-red-500" />
                    <span>Google Maps</span>
                  </a>
                </LusionMagnetic>
              </div>
            </div>

            <div className="lg:col-span-6">
              <CinematicImageExpand
                src="/assets/hero_building.png"
                alt="VGM Soft Tech Coimbatore Facility"
                caption="Saibaba Colony, Coimbatore, Tamil Nadu — Enterprise Software Engineering & Training Division"
              />
            </div>

          </div>
        </LusionRevealBlock>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {/* 12. SECTION: ADMISSION & FELLOWSHIP MILESTONE (PRE-FOOTER)   */}
      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <section
        id="scroll-nav-section"
        className="relative z-10 py-16 sm:py-24 px-4 sm:px-8 lg:px-12 bg-gradient-to-b from-white via-[#F8FAFC] to-[#F1F5F9] border-t border-black/[0.08] text-[#111111] overflow-hidden"
      >
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.85, ease: LUSION_EASE }}
            className="rounded-3xl bg-[#111111] text-white p-8 sm:p-14 relative overflow-hidden shadow-2xl"
          >
            {/* Ambient emerald glow aura */}
            <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 bg-[#1E9E54]/20 rounded-full blur-3xl animate-orb" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 bg-[#43C170]/15 rounded-full blur-3xl animate-orb" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-4 max-w-2xl">
                <LusionRevealBlock variant="left">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[#43C170] text-xs font-mono font-bold uppercase tracking-widest">
                    <Sparkles className="w-3.5 h-3.5 text-[#43C170]" />
                    <span>NEXT SPRINT COHORT: 15TH DECEMBER 2026</span>
                  </div>
                </LusionRevealBlock>
                <CinematicTextReveal
                  text="Ready to Build Production Software at VGM?"
                  tag="h2"
                  className="text-3xl sm:text-5xl font-black text-white tracking-tight font-heading leading-tight"
                />
                <LusionMaskLine delay={0.12}>
                  <p className="text-sm sm:text-base text-white/70 font-light leading-relaxed">
                    Join our hands-on engineering pods in Saibaba Colony, Coimbatore. Work on live client codebases, ship verified PRs, and graduate with a verified experience letter.
                  </p>
                </LusionMaskLine>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 shrink-0">
                <LusionMagnetic strength={8}>
                  <Link
                    to="/courses"
                    className="px-6 py-4 bg-[#1E9E54] hover:bg-[#14723B] text-white font-bold rounded-2xl text-xs sm:text-sm uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-2 group"
                  >
                    <span>Explore All 6 Tracks</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </LusionMagnetic>
                <LusionMagnetic strength={8}>
                  <Link
                    to="/enrol"
                    className="px-6 py-4 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold rounded-2xl text-xs sm:text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2"
                  >
                    <span>Enrol in Next Cohort</span>
                    <ArrowUpRight className="w-4 h-4 text-[#43C170]" />
                  </Link>
                </LusionMagnetic>
              </div>
            </div>

            {/* Bottom credential micro-strip */}
            <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-white/50">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#43C170]" />
                <span>VGM Soft Tech Verified Academy</span>
              </div>
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#43C170]" />
                <span>Saibaba Colony Tech Hub, Coimbatore</span>
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#43C170]" />
                <span>400+ Hours Practical Live Sprints</span>
              </div>
            </div>

          </motion.div>
        </div>
      </section>

      {/* Curriculum Syllabus Modal */}
      <SyllabusDownloadModal
        isOpen={isSyllabusModalOpen}
        onClose={() => setIsSyllabusModalOpen(false)}
        defaultCourseSlug={syllabusCourseSlug}
      />

    </div>
  );
};
