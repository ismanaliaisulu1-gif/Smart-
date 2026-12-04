import React from 'react';
import { CarTaxiFront, ExternalLink } from 'lucide-react';
import { getQajetTaxiUrl } from '../data/qajetTaxi.ts';
import { UI_COPY } from '../i18n/translations.ts';
import type { Language } from '../types/city.ts';

interface QajetTaxiSectionProps {
  language: Language;
}

const CityTaxiIllustration: React.FC = () => (
  <svg
    viewBox="0 0 560 300"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="Modern city taxi illustration"
    className="w-full h-full object-contain select-none"
  >
    <defs>
      <linearGradient id="skyBg" x1="0" y1="0" x2="560" y2="300" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f0f7ff" />
        <stop offset="100%" stopColor="#e0eefc" />
      </linearGradient>
      <linearGradient id="carBody" x1="115" y1="138" x2="438" y2="218" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="65%" stopColor="#f1f5f9" />
        <stop offset="100%" stopColor="#e2e8f0" />
      </linearGradient>
      <linearGradient id="carAccent" x1="120" y1="175" x2="440" y2="175" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0B4EA2" />
        <stop offset="100%" stopColor="#0284c7" />
      </linearGradient>
      <linearGradient id="cabGlass" x1="205" y1="116" x2="365" y2="162" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1e3a5f" />
        <stop offset="100%" stopColor="#0f2942" />
      </linearGradient>
    </defs>

    {/* Clean Daylight Civic Sky Backdrop */}
    <rect width="560" height="300" rx="16" fill="url(#skyBg)" />

    {/* Subtle Kyzylorda Daytime Skyline Silhouette */}
    <g fill="#cbd5e1" opacity="0.7">
      <rect x="36" y="124" width="38" height="96" rx="3" />
      <rect x="82" y="96" width="46" height="124" rx="3" />
      <rect x="136" y="138" width="34" height="82" rx="3" />
      <rect x="358" y="108" width="42" height="112" rx="3" />
      <rect x="408" y="84" width="52" height="136" rx="3" />
      <rect x="468" y="128" width="48" height="92" rx="3" />
    </g>

    {/* Subtle Architectural Window Accents */}
    <g fill="#ffffff" opacity="0.75">
      <rect x="92" y="110" width="8" height="6" rx="1" />
      <rect x="108" y="110" width="8" height="6" rx="1" />
      <rect x="92" y="126" width="8" height="6" rx="1" />
      <rect x="420" y="98" width="10" height="6" rx="1" />
      <rect x="438" y="98" width="10" height="6" rx="1" />
      <rect x="420" y="116" width="10" height="6" rx="1" />
      <rect x="368" y="124" width="8" height="6" rx="1" />
    </g>

    {/* Horizon Curb Line */}
    <line x1="0" y1="220" x2="560" y2="220" stroke="#94a3b8" strokeWidth="2" />

    {/* Clean Urban Road Surface */}
    <rect x="0" y="220" width="560" height="80" fill="#475569" />
    <g stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" strokeDasharray="24 22" opacity="0.8">
      <line x1="24" y1="258" x2="536" y2="258" />
    </g>

    {/* Ground Shadow */}
    <ellipse cx="278" cy="226" rx="164" ry="11" fill="#1e293b" opacity="0.32" />

    {/* Roof Taxi Sign */}
    <rect x="245" y="94" width="66" height="22" rx="6" fill="#f59e0b" />
    <rect x="249" y="98" width="58" height="14" rx="4" fill="#fbbf24" />
    <text
      x="278"
      y="109"
      textAnchor="middle"
      fill="#0f172a"
      fontSize="10"
      fontWeight="800"
      fontFamily="Plus Jakarta Sans, sans-serif"
      letterSpacing="1.5"
    >
      TAXI
    </text>

    {/* Car Upper Cabin */}
    <path
      d="M178 158 L216 116 C222 110 230 107 240 107 L328 107 C340 107 351 112 360 121 L396 158 Z"
      fill="url(#carBody)"
      stroke="#cbd5e1"
      strokeWidth="1.5"
    />

    {/* Windows */}
    <path
      d="M196 154 L224 123 C228 119 234 117 240 117 L282 117 L282 154 Z"
      fill="url(#cabGlass)"
    />
    <path
      d="M292 117 L327 117 C336 117 344 121 350 127 L377 154 L292 154 Z"
      fill="url(#cabGlass)"
    />
    {/* Subtle Window Reflection */}
    <path d="M236 121 L252 121 L234 150 L218 150 Z" fill="#93c5fd" opacity="0.28" />
    <path d="M312 121 L326 121 L308 150 L294 150 Z" fill="#93c5fd" opacity="0.24" />

    {/* Main Sedan Body */}
    <path
      d="M114 176 C114 162 126 154 146 154 L406 154 C428 154 444 165 446 183 L446 202 C446 209 440 214 432 214 L126 214 C118 214 114 208 114 200 Z"
      fill="url(#carBody)"
      stroke="#cbd5e1"
      strokeWidth="1.5"
    />

    {/* Civic Blue Stripe & Checkered Taxi Band */}
    <rect x="122" y="179" width="318" height="10" rx="4" fill="url(#carAccent)" />
    <g fill="#fbbf24">
      <rect x="218" y="180" width="10" height="4" />
      <rect x="238" y="180" width="10" height="4" />
      <rect x="258" y="180" width="10" height="4" />
      <rect x="278" y="180" width="10" height="4" />
      <rect x="298" y="180" width="10" height="4" />
      <rect x="228" y="184" width="10" height="4" />
      <rect x="248" y="184" width="10" height="4" />
      <rect x="268" y="184" width="10" height="4" />
      <rect x="288" y="184" width="10" height="4" />
      <rect x="308" y="184" width="10" height="4" />
    </g>

    {/* Door Handles */}
    <rect x="240" y="164" width="16" height="3.5" rx="1.75" fill="#94a3b8" />
    <rect x="316" y="164" width="16" height="3.5" rx="1.75" fill="#94a3b8" />

    {/* Headlight & Taillight */}
    <rect x="424" y="169" width="20" height="9" rx="4.5" fill="#fef08a" stroke="#eab308" strokeWidth="1" />
    <rect x="115" y="167" width="14" height="10" rx="3" fill="#ef4444" />

    {/* Wheel Arches */}
    <path d="M148 214 A34 34 0 0 1 216 214 Z" fill="#1e293b" />
    <path d="M342 214 A34 34 0 0 1 410 214 Z" fill="#1e293b" />

    {/* Rear Wheel */}
    <circle cx="182" cy="214" r="26" fill="#1e293b" stroke="#475569" strokeWidth="3" />
    <circle cx="182" cy="214" r="14" fill="#e2e8f0" />
    <circle cx="182" cy="214" r="6" fill="#0B4EA2" />

    {/* Front Wheel */}
    <circle cx="376" cy="214" r="26" fill="#1e293b" stroke="#475569" strokeWidth="3" />
    <circle cx="376" cy="214" r="14" fill="#e2e8f0" />
    <circle cx="376" cy="214" r="6" fill="#0B4EA2" />

    {/* Subtle Route Pin Accent */}
    <g transform="translate(62, 62)">
      <circle cx="16" cy="16" r="14" fill="#0B4EA2" fillOpacity="0.12" stroke="#0B4EA2" strokeWidth="1.5" />
      <circle cx="16" cy="16" r="5" fill="#0B4EA2" />
    </g>
  </svg>
);

export const QajetTaxiSection: React.FC<QajetTaxiSectionProps> = ({ language }) => {
  const copy = UI_COPY[language];
  const qajetUrl = getQajetTaxiUrl();

  return (
    <section className="bg-slate-50 text-slate-900 border-t border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 py-10 lg:py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10 shadow-sm grid lg:grid-cols-12 gap-8 items-center">
          {/* Left: Heading, 1-line Description & Prominent CTA */}
          <div className="lg:col-span-6 space-y-4">
            <div className="text-xs font-semibold tracking-wide text-[#0B4EA2]">
              {copy.taxi.sectionLabel}
            </div>

            <h2
              className="font-display font-bold tracking-tight text-slate-900 leading-[1.15]"
              style={{
                fontSize: 'clamp(1.65rem, 2.8vw, 2.4rem)',
                textWrap: 'balance',
              }}
            >
              {copy.taxi.headline}
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              {copy.taxi.description}
            </p>

            <div className="pt-2">
              <a
                href={qajetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-12 inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#0B4EA2] rounded-xl shadow-sm transition-all duration-150 hover:bg-[#093D82] hover:-translate-y-0.5 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B4EA2] whitespace-nowrap"
              >
                <CarTaxiFront className="w-5 h-5 shrink-0" />
                <span>{copy.taxi.ctaBtn}</span>
                <ExternalLink className="w-4 h-4 shrink-0 opacity-85" />
              </a>
            </div>
          </div>

          {/* Right: Original Custom-Drawn Vector Taxi Illustration */}
          <div className="lg:col-span-6">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50 aspect-[16/9]">
              <CityTaxiIllustration />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
