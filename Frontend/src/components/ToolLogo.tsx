import React, { useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bot,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Code2,
  Cpu,
  Database,
  FileCode2,
  FileSearch,
  FileText,
  Gauge,
  GitBranch,
  Globe,
  Layers,
  LayoutTemplate,
  Lightbulb,
  Megaphone,
  Palette,
  PenTool,
  Search,
  Settings2,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
  Type,
  Users,
  Wand2,
  Workflow,
  Wrench
} from 'lucide-react';

interface BrandMatch {
  slug: string;
  color: string;
}

const BRAND_MAP: Array<[RegExp, BrandMatch]> = [
  [/gemini/i, { slug: 'googlegemini', color: '4285F4' }],
  [/copilot/i, { slug: 'githubcopilot', color: '111827' }],
  [/cursor/i, { slug: 'cursor', color: '111827' }],
  [/^git$/i, { slug: 'git', color: 'F05032' }],
  [/github/i, { slug: 'github', color: '181717' }],
  [/python/i, { slug: 'python', color: '3776AB' }],
  [/numpy/i, { slug: 'numpy', color: '013243' }],
  [/pandas/i, { slug: 'pandas', color: '150458' }],
  [/scikit/i, { slug: 'scikitlearn', color: 'F7931E' }],
  [/jupyter/i, { slug: 'jupyter', color: 'F37626' }],
  [/langchain|langgraph/i, { slug: 'langchain', color: '1C3C3C' }],
  [/n8n/i, { slug: 'n8n', color: 'EA4B71' }],
  [/html/i, { slug: 'html5', color: 'E34F26' }],
  [/tailwind/i, { slug: 'tailwindcss', color: '06B6D4' }],
  [/javascript/i, { slug: 'javascript', color: 'F7DF1E' }],
  [/typescript/i, { slug: 'typescript', color: '3178C6' }],
  [/react\s*native/i, { slug: 'react', color: '61DAFB' }],
  [/react\s*router/i, { slug: 'reactrouter', color: 'CA4245' }],
  [/react/i, { slug: 'react', color: '61DAFB' }],
  [/next\.?js/i, { slug: 'nextdotjs', color: '000000' }],
  [/vite/i, { slug: 'vite', color: '646CFF' }],
  [/mongodb/i, { slug: 'mongodb', color: '47A248' }],
  [/express/i, { slug: 'express', color: '000000' }],
  [/node\.?js/i, { slug: 'nodedotjs', color: '339933' }],
  [/zod/i, { slug: 'zod', color: '3E67B1' }],
  [/postgres/i, { slug: 'postgresql', color: '4169E1' }],
  [/mysql/i, { slug: 'mysql', color: '4479A1' }],
  [/django/i, { slug: 'django', color: '092E20' }],
  [/fastapi/i, { slug: 'fastapi', color: '009688' }],
  [/docker/i, { slug: 'docker', color: '2496ED' }],
  [/spring/i, { slug: 'springboot', color: '6DB33F' }],
  [/^java$/i, { slug: 'openjdk', color: 'ED8B00' }],
  [/wordpress/i, { slug: 'wordpress', color: '21759B' }],
  [/elementor/i, { slug: 'elementor', color: '92003B' }],
  [/woocommerce/i, { slug: 'woocommerce', color: '96588A' }],
  [/yoast/i, { slug: 'yoast', color: 'A4286A' }],
  [/flutter/i, { slug: 'flutter', color: '02569B' }],
  [/dart/i, { slug: 'dart', color: '0175C2' }],
  [/kotlin/i, { slug: 'kotlin', color: '7F52FF' }],
  [/jetpack/i, { slug: 'jetpackcompose', color: '4285F4' }],
  [/android/i, { slug: 'androidstudio', color: '3DDC84' }],
  [/play\s*store/i, { slug: 'googleplay', color: '414141' }],
  [/expo/i, { slug: 'expo', color: '000020' }],
  [/firebase|firestore|fcm/i, { slug: 'firebase', color: 'DD2C00' }],
  [/figma/i, { slug: 'figma', color: 'F24E1E' }],
  [/search\s*console/i, { slug: 'googlesearchconsole', color: '458CF5' }],
  [/analytics/i, { slug: 'googleanalytics', color: 'E37400' }],
  [/google\s*ads|meta/i, { slug: 'googleads', color: '4285F4' }],
  [/json/i, { slug: 'json', color: '000000' }]
];

function FallbackIcon({ tool }: { tool: string }) {
  const t = tool.toLowerCase();
  if (t.includes('technical seo')) return <Settings2 className="w-5 h-5 text-blue-600" />;
  if (t.includes('on-page seo')) return <FileSearch className="w-5 h-5 text-emerald-600" />;
  if (t.includes('vitals')) return <Gauge className="w-5 h-5 text-rose-600" />;
  if (t.includes('seo')) return <Search className="w-5 h-5 text-blue-600" />;
  if (t.includes('workflow') || t.includes('automation') || t.includes('webhook')) {
    return <Workflow className="w-5 h-5 text-amber-600" />;
  }
  if (t.includes('prompt')) return <Wand2 className="w-5 h-5 text-emerald-600" />;
  if (t.includes('tool calling')) return <Wrench className="w-5 h-5 text-indigo-600" />;
  if (t.includes('agent') || t.includes('bot')) return <Bot className="w-5 h-5 text-indigo-600" />;
  if (t.includes('observability')) return <Activity className="w-5 h-5 text-emerald-600" />;
  if (t.includes('evaluation')) return <CheckCircle2 className="w-5 h-5 text-blue-600" />;
  if (t.includes('embedding')) return <Cpu className="w-5 h-5 text-purple-600" />;
  if (t.includes('vector') || t.includes('rag') || t.includes('db')) {
    return <Database className="w-5 h-5 text-emerald-600" />;
  }
  if (t.includes('api') || t.includes('rest')) return <Globe className="w-5 h-5 text-cyan-600" />;
  if (t.includes('typography')) return <Type className="w-5 h-5 text-slate-800" />;
  if (t.includes('color')) return <Palette className="w-5 h-5 text-pink-600" />;
  if (t.includes('brand')) return <Award className="w-5 h-5 text-amber-600" />;
  if (t.includes('social')) return <Share2 className="w-5 h-5 text-sky-600" />;
  if (t.includes('wirefram')) return <LayoutTemplate className="w-5 h-5 text-indigo-600" />;
  if (t.includes('flow')) return <GitBranch className="w-5 h-5 text-emerald-600" />;
  if (t.includes('usability')) return <CheckSquare className="w-5 h-5 text-teal-600" />;
  if (t.includes('research') || t.includes('user')) return <Users className="w-5 h-5 text-violet-600" />;
  if (t.includes('ideation')) return <Lightbulb className="w-5 h-5 text-amber-500" />;
  if (t.includes('audit')) return <ClipboardCheck className="w-5 h-5 text-blue-600" />;
  if (t.includes('copywriting')) return <PenTool className="w-5 h-5 text-rose-600" />;
  if (t.includes('campaign')) return <Megaphone className="w-5 h-5 text-orange-600" />;
  if (t.includes('strategy')) return <FileText className="w-5 h-5 text-emerald-600" />;
  if (t.includes('security') || t.includes('auth') || t.includes('jwt') || t.includes('rules')) {
    return <ShieldCheck className="w-5 h-5 text-emerald-600" />;
  }
  if (t.includes('mobile') || t.includes('navigation')) return <Smartphone className="w-5 h-5 text-sky-600" />;
  if (t.includes('xgboost')) return <BarChart3 className="w-5 h-5 text-orange-600" />;
  if (t.includes('prototype') || t.includes('system') || t.includes('layout') || t.includes('handoff') || t.includes('scaffolding')) {
    return <Layers className="w-5 h-5 text-purple-600" />;
  }
  if (t.includes('code') || t.includes('hook') || t.includes('ssr') || t.includes('room') || t.includes('retrofit')) {
    return <FileCode2 className="w-5 h-5 text-slate-700" />;
  }
  if (t.includes('tool')) return <Code2 className="w-5 h-5 text-[#1E9E54]" />;
  if (t.includes('ai') || t.includes('llm')) return <Sparkles className="w-5 h-5 text-[#1E9E54]" />;
  return <Terminal className="w-5 h-5 text-[#1E9E54]" />;
}

export const ToolLogo: React.FC<{ tool: string }> = ({ tool }) => {
  return (
    <span className="inline-flex items-center justify-center transition-transform duration-300 ease-out hover:scale-125 group-hover:scale-125">
      <ToolLogoGraphic tool={tool} />
    </span>
  );
};

const ToolLogoGraphic: React.FC<{ tool: string }> = ({ tool }) => {
  const [imgFailed, setImgFailed] = useState(false);

  // Built-in inline brand SVGs (reliable even when CDN slugs change)
  if (/chatgpt|openai/i.test(tool)) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#10A37F]" aria-label={`${tool} logo`}>
        <path d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5Z" />
      </svg>
    );
  }

  if (/claude|anthropic/i.test(tool)) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#D97757]" aria-label={`${tool} logo`}>
        <path d="M12 1.5l1.6 6.2 4.9-4.1-2.5 5.9 6.2-1.1-5.1 3.8 5.6 2.9-6.2.4 3.5 5.4-5.2-3.6-.8 6.2-2.2-5.9-4.5 4.5 2-6-6.2.6 5-3.9-5.8-2.6 6.2-.5-3.8-5.1 5.4 3.4L12 1.5z" />
      </svg>
    );
  }

  if (/vs\s*code|visual\s*studio/i.test(tool)) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#007ACC]" aria-label={`${tool} logo`}>
        <path d="M17.583 2.048a1.5 1.5 0 0 0-1.613.285L7.63 9.93 3.99 7.17a1 1 0 0 0-1.28.06l-1.2 1.09a1 1 0 0 0-.01 1.48L4.91 12l-3.41 2.2a1 1 0 0 0 .01 1.48l1.2 1.09a1 1 0 0 0 1.28.06l3.64-2.76 8.34 7.597a1.5 1.5 0 0 0 2.51-1.106V3.44a1.5 1.5 0 0 0-.897-1.392zM16.5 6.86v10.28L10.35 12 16.5 6.86z" />
      </svg>
    );
  }

  if (/css/i.test(tool) && !/tailwind/i.test(tool)) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#1572B6]" aria-label={`${tool} logo`}>
        <path d="M1.5 0h21l-1.91 21.563L11.977 24l-8.565-2.438L1.5 0zm17.09 4.413L5.41 4.41l.213 2.622 10.125.002-.255 2.716h-6.64l.24 2.573h6.182l-.366 3.523-2.91.804-2.956-.81-.188-2.11h-2.61l.29 3.855L12 19.288l5.373-1.53L18.59 4.414z" />
      </svg>
    );
  }

  if (/canva/i.test(tool)) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-label={`${tool} logo`}>
        <circle cx="12" cy="12" r="11" fill="#00C4CC" />
        <text x="12" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="bold" fontFamily="sans-serif">
          C
        </text>
      </svg>
    );
  }

  const match = BRAND_MAP.find(([regex]) => regex.test(tool))?.[1];

  if (match && !imgFailed) {
    return (
      <img
        src={`https://cdn.simpleicons.org/${match.slug}/${match.color}`}
        alt={`${tool} logo`}
        className="w-5 h-5 object-contain"
        loading="lazy"
        onError={() => setImgFailed(true)}
      />
    );
  }

  return <FallbackIcon tool={tool} />;
};
