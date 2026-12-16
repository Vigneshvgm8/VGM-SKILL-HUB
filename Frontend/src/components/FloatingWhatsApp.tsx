import React from 'react';
import { motion } from 'motion/react';
import { CONTACT_INFO } from '../config/programData.js';
import { LusionMagnetic } from './LusionMotionPrimitives.js';

export const FloatingWhatsApp: React.FC = () => {
  const message = encodeURIComponent(
    'Hello VGM Skill Hub, I would like to inquire about the 2026 Internship & Training Programs.'
  );
  const whatsappUrl = `${CONTACT_INFO.whatsappUrl}?text=${message}`;

  return (
    <motion.aside
      initial={{ opacity: 0, scale: 0.7, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Contact options"
      className="fixed bottom-6 right-6 z-40 flex items-center group no-print"
    >
      <LusionMagnetic strength={8}>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="WhatsApp Us"
          aria-label="Chat with VGM Skill Hub admissions team on WhatsApp"
          className="relative flex items-center justify-center w-12 h-12 bg-gradient-to-br from-[#25D366] to-[#128C7E] text-white rounded-full ring-1 ring-white/25 shadow-[0_10px_28px_rgba(37,211,102,0.42)] hover:shadow-[0_14px_34px_rgba(18,140,126,0.55)] hover:-translate-y-0.5 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366]"
        >
          <span className="relative flex items-center justify-center w-6 h-6 shrink-0">
            <svg
              viewBox="0 0 32 32"
              className="w-6 h-6 fill-white group-hover:scale-110 transition-transform duration-300"
              aria-hidden="true"
            >
              <path d="M16.01 3.2C8.95 3.2 3.22 8.93 3.22 15.99c0 2.25.59 4.45 1.71 6.39L3.1 29.06l6.85-1.79a12.74 12.74 0 0 0 6.06 1.54h.01c7.05 0 12.78-5.73 12.78-12.79 0-3.42-1.33-6.63-3.75-9.05A12.7 12.7 0 0 0 16.01 3.2zm0 23.43h-.01a10.6 10.6 0 0 1-5.41-1.48l-.39-.23-4.07 1.07 1.09-3.97-.25-.4a10.57 10.57 0 0 1-1.63-5.63c0-5.86 4.77-10.63 10.64-10.63 2.84 0 5.51 1.11 7.52 3.12a10.56 10.56 0 0 1 3.11 7.52c0 5.87-4.77 10.63-10.6 10.63zm5.83-7.96c-.32-.16-1.89-.93-2.18-1.04-.29-.11-.5-.16-.72.16-.21.32-.82 1.04-1.01 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.78-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.47 4.84.76.33 1.36.53 1.82.68.77.24 1.46.21 2.01.13.61-.09 1.89-.77 2.15-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37z" />
            </svg>
          </span>
        </a>
      </LusionMagnetic>
    </motion.aside>
  );
};
