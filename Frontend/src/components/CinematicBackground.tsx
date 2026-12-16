import React from 'react';

export const CinematicBackground: React.FC = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      {/* Luxury off-white base */}
      <div className="absolute inset-0 bg-[#FBFBFD]" />

      {/* Lightweight radial-gradient ambient glows (no heavy GPU blur filters or scroll listeners) */}
      <div
        className="absolute -top-[18%] -left-[10%] w-[760px] h-[760px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(16,185,129,0.09) 0%, rgba(16,185,129,0.02) 45%, transparent 70%)',
        }}
      />
      <div
        className="absolute top-[38%] -right-[14%] w-[680px] h-[680px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(20,184,166,0.08) 0%, rgba(16,185,129,0.02) 45%, transparent 70%)',
        }}
      />
      <div
        className="absolute -bottom-[12%] left-[18%] w-[840px] h-[560px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(5,150,105,0.06) 0%, transparent 68%)',
        }}
      />

      {/* Static subtle luxury micro-grid */}
      <div
        className="absolute inset-0 opacity-[0.028]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)',
          backgroundSize: '80px 80px',
        }}
      />
    </div>
  );
};
