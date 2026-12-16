import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Home } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[80vh] bg-[#FFFFFF] flex items-center justify-center px-4 pt-32 pb-20 font-body">
      <div className="max-w-md w-full text-center space-y-6 bg-[#F7F8FA] border border-black/10 rounded-3xl p-8 sm:p-10 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-[#1E9E54]/10 border border-[#1E9E54]/20 text-[#1E9E54] flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#1E9E54]">
            404 · Page Not Found
          </span>
          <h1 className="text-2xl sm:text-3xl font-heading font-black text-[#111111] tracking-tight">
            We couldn&apos;t find that page
          </h1>
          <p className="text-xs sm:text-sm text-[#666666] leading-relaxed">
            The link may be outdated or the page may have moved. Use the buttons below to return to VGM Skill Hub.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#111111] hover:bg-[#1E9E54] text-white text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/courses"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-black/10 bg-white hover:bg-black/5 text-[#111111] text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Browse Courses</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
