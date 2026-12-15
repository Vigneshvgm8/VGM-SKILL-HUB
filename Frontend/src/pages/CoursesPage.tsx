import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { CourseItem, COURSES_CATALOG } from '../config/coursesData.js';
import { getApiUrl } from '../config/api.js';
import { Search, ArrowRight, Sparkles, Clock, MapPin, Layers, CheckCircle2 } from 'lucide-react';

export const CoursesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [courses, setCourses] = useState<CourseItem[]>(() => COURSES_CATALOG);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>(() => searchParams.get('category') || 'All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) {
      setSelectedCategory(paramCat);
    }
  }, [searchParams]);

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    if (cat === 'All') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ category: cat }, { replace: true });
    }
  };

  useEffect(() => {
    fetch(getApiUrl('/api/courses'))
      .then(res => res.json())
      .then(data => {
        if (data.courses && Array.isArray(data.courses)) {
          setCourses(data.courses);
        }
      })
      .catch(err => {
        console.warn('[Courses] Using catalog fallback:', err);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  const filteredCourses = useMemo(() => {
    return courses.filter(course => {
      if (selectedCategory !== 'All' && course.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = course.title.toLowerCase().includes(q);
        const matchesDesc = (course.shortDescription || '').toLowerCase().includes(q);
        const matchesTools = (course.tools || []).some(t => t.toLowerCase().includes(q));
        const matchesCat = (course.category || '').toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesTools && !matchesCat) {
          return false;
        }
      }
      return true;
    });
  }, [courses, selectedCategory, searchQuery]);

  const categoryFilters = useMemo(() => {
    const dynamicCats = Array.from(new Set(courses.map(c => c.category).filter(Boolean)));
    const list = ['All', ...dynamicCats];
    return list.map(cat => ({
      name: cat,
      count: cat === 'All' ? courses.length : courses.filter(c => c.category === cat).length
    }));
  }, [courses]);

  const groupedCourses = useMemo(() => {
    return filteredCourses.reduce<Record<string, CourseItem[]>>((acc, course) => {
      const cat = course.category || 'Other Programs';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(course);
      return acc;
    }, {});
  }, [filteredCourses]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111111] selection:bg-[#1E9E54]/20 selection:text-[#111111] pt-28 sm:pt-32 pb-24 font-body">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        {/* 1. Modern Dark-Accent Editorial Hero Banner */}
        <section className="relative rounded-3xl bg-[#0F172A] text-white p-7 sm:p-10 overflow-hidden shadow-[0_24px_60px_rgba(15,23,42,0.18)]">
          <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#1E9E54]/25 blur-[90px]" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-emerald-400/10 blur-[80px]" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-mono font-bold uppercase tracking-widest text-[#43C170]">
                <span className="w-2 h-2 rounded-full bg-[#43C170] animate-pulse" />
                <span>{courses.length} Industry-Ready Programs · 2026 Cohort</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black tracking-[-0.03em] leading-[1.08] font-heading">
                Build Real Production Skills
              </h1>

              <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Choose from hands-on tracks in AI &amp; Emerging Tech, Full-Stack Web, Mobile App Development, and UI/UX — mentored by practicing engineers in Coimbatore.
              </p>

              {/* Search Bar */}
              <div className="pt-2 max-w-lg relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 mt-1 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search courses, frameworks, or tools (e.g. React, RAG, Flutter)..."
                  className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:bg-white/15 focus:border-[#43C170] transition-all"
                />
              </div>
            </div>

            <div className="lg:col-span-4 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Tracks</span>
                <div className="text-2xl font-black font-heading text-white">{courses.length}</div>
                <span className="text-[11px] text-[#43C170] font-semibold">Live &amp; Enrolling</span>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Training Mode</span>
                <div className="text-2xl font-black font-heading text-white">Hybrid</div>
                <span className="text-[11px] text-slate-300">Campus + Live</span>
              </div>
              <div className="col-span-2 rounded-2xl bg-[#1E9E54]/15 border border-[#1E9E54]/30 p-3.5 flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#43C170] shrink-0" />
                <span className="text-xs text-slate-200 font-medium">
                  Includes live client codebase sprints &amp; verified experience certificate.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Category Filter Bar */}
        <section className="flex flex-wrap items-center gap-2">
          {categoryFilters.map(cat => {
            const isActive = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => handleSelectCategory(cat.name)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer border ${
                  isActive
                    ? 'bg-[#111827] border-[#111827] text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-[#1E9E54] hover:text-[#14723B]'
                }`}
              >
                {cat.name === 'All' ? `All Tracks (${cat.count})` : `${cat.name} (${cat.count})`}
              </button>
            );
          })}
        </section>

        {/* 3. Courses Grouped by Category Domain */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(n => (
              <div key={n} className="h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center space-y-3 shadow-xs">
            <Sparkles className="w-7 h-7 text-[#1E9E54] mx-auto" />
            <h3 className="text-lg font-extrabold text-slate-900">No matching courses found</h3>
            <p className="text-sm text-slate-500">
              Try clearing your search or selecting another category.
            </p>
            <button
              type="button"
              onClick={() => {
                handleSelectCategory('All');
                setSearchQuery('');
              }}
              className="px-5 py-2.5 rounded-xl bg-[#1E9E54] text-white text-xs font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-12">
            {Object.entries(groupedCourses).map(([categoryName, categoryCourses]) => (
              <section key={categoryName} className="space-y-5">
                {/* Category Heading */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#E9F9EF] border border-[#1E9E54]/20 text-[#1E9E54] flex items-center justify-center">
                      <Layers className="w-4 h-4" />
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-heading tracking-tight">
                      {categoryName}
                    </h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-mono font-bold text-slate-600">
                    {categoryCourses.length} {categoryCourses.length === 1 ? 'Course' : 'Courses'}
                  </span>
                </div>

                {/* 3-Column Card Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {categoryCourses.map((course, idx) => (
                    <motion.div
                      key={course.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.2) }}
                      className="h-full"
                    >
                      <div className="group flex flex-col h-full bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-[0_20px_45px_-12px_rgba(15,23,42,0.12)] hover:border-[#1E9E54]/50 hover:-translate-y-1 transition-all duration-200">
                        {/* Course Banner */}
                        <Link to={`/courses/${course.slug}`} className="relative block aspect-video bg-slate-100 overflow-hidden">
                          {course.thumbnail ? (
                            <img
                              src={course.thumbnail}
                              alt={course.title}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full bg-[#E9F9EF] flex items-center justify-center text-[#1E9E54] font-heading font-bold text-sm">
                              {course.title}
                            </div>
                          )}

                          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#0F172A]/85 backdrop-blur-xs text-white text-[11px] font-mono font-bold">
                            {course.startingFeeFormatted || `₹${(course.startingFee || 40000).toLocaleString('en-IN')}`}
                          </div>

                          {course.badge && (
                            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-xs text-slate-800 text-[10px] font-extrabold uppercase tracking-wider shadow-2xs">
                              {course.badge}
                            </div>
                          )}
                        </Link>

                        {/* Card Body */}
                        <div className="flex flex-col flex-1 p-5 gap-3">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700">
                              <Clock className="w-3 h-3 text-[#1E9E54]" />
                              <span>{course.duration || `${course.durationWeeks || 6} Weeks`}</span>
                            </span>
                            <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-[#14723B] border border-emerald-200/70">
                              {course.level || 'Beginner'}
                            </span>
                          </div>

                          <Link to={`/courses/${course.slug}`}>
                            <h3 className="text-lg font-extrabold text-slate-900 leading-snug group-hover:text-[#1E9E54] transition-colors font-heading">
                              {course.title}
                            </h3>
                          </Link>

                          <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed flex-1 line-clamp-2">
                            {course.shortDescription || course.headline}
                          </p>

                          {Array.isArray(course.tools) && course.tools.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {course.tools.slice(0, 3).map(tool => (
                                <span
                                  key={tool}
                                  className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium font-mono"
                                >
                                  {tool}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Footer Actions */}
                          <div className="pt-3 mt-1 border-t border-slate-100 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 truncate">
                              <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                              <span className="truncate">
                                {course.mode ? course.mode.split('(')[0].trim() : 'Hybrid'}
                              </span>
                            </span>

                            <div className="flex items-center gap-2 shrink-0">
                              <Link
                                to={`/enrol?course=${course.slug}`}
                                className="px-3 py-1.5 rounded-lg bg-[#1E9E54] hover:bg-[#14723B] text-white text-xs font-bold transition-colors"
                              >
                                Enrol
                              </Link>
                              <Link
                                to={`/courses/${course.slug}`}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                              >
                                <span>Details</span>
                                <ArrowRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
