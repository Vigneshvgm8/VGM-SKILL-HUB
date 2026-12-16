import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import AdminDashboard from './pages/AdminDashboard.js';

function AdminNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] p-6 text-center">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl space-y-4">
        <div className="text-4xl font-heading font-black text-slate-900">404</div>
        <h1 className="text-lg font-heading font-bold text-slate-900">Page Not Found</h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          The requested admin route does not exist. Return to the Admin Dashboard to continue.
        </p>
        <Link
          to="/"
          className="inline-block w-full py-3 rounded-xl bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider hover:bg-[#1E9E54] transition-colors"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  // Use '/' as basename when hosted at domain root (Hostinger subdomain or root)
  // Use '/adminweb' only when served under that subpath (local dev at /adminweb/)
  const basename = (typeof window !== 'undefined' && window.location.pathname.startsWith('/adminweb'))
    ? '/adminweb'
    : '/';

  return (
    <BrowserRouter basename={basename}>
      <div className="min-h-screen bg-[#F8F9FA] text-[#111111]">
        <Routes>
          <Route path="/" element={<AdminDashboard />} />
          <Route path="/dashboard" element={<AdminDashboard />} />
          <Route path="*" element={<AdminNotFound />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
