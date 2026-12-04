import React from 'react';
import { ArrowRight, Building2, Compass, LogIn, UserCheck } from 'lucide-react';
import { QajetTaxiSection } from './QajetTaxiSection.tsx';
import { UI_COPY } from '../i18n/translations.ts';
import type {
  AuthUser,
  CameraIncident,
  ComplaintRecord,
  EmergencyAlert,
  EmergencyThresholds,
  Language,
  UserRole,
} from '../types/city.ts';

interface HomeLandingProps {
  language: Language;
  user: AuthUser | null;
  loadingData: boolean;
  complaints: ComplaintRecord[];
  cameraIncidents: CameraIncident[];
  emergencyAlerts: EmergencyAlert[];
  emergencyThresholds: EmergencyThresholds;
  onNavigate: (view: 'map' | 'mobility' | 'ai109' | 'tourism' | 'workspace') => void;
  onOpenAuth: (role: UserRole) => void;
  onOrderTaxi: (dest?: { name: string; lat: number; lng: number }) => void;
}

const ENTRY_COPY: Record<
  Language,
  {
    captionTitle: string;
    captionSub: string;
    roleHint: string;
  }
> = {
  kk: {
    captionTitle: 'Сырдария цифрлық дәлізі',
    captionSub: 'Қала картасы · AI 109 · Смарт көлік · Департамент',
    roleHint: 'Кіру рөлін таңдаңыз',
  },
  ru: {
    captionTitle: 'Цифровой коридор Сырдарьи',
    captionSub: 'Карта города · AI 109 · Умный транспорт · Департамент',
    roleHint: 'Выберите режим входа',
  },
  en: {
    captionTitle: 'Syr Darya Digital Corridor',
    captionSub: 'City Map · AI 109 · Smart Mobility · Department',
    roleHint: 'Select your access mode',
  },
};

export const HomeLanding: React.FC<HomeLandingProps> = ({
  language,
  user,
  onNavigate,
  onOpenAuth,
}) => {
  const copy = UI_COPY[language];
  const t = ENTRY_COPY[language];

  return (
    <div className="bg-white">
      <section className="bg-white text-slate-900">
        <div className="w-full max-w-[1440px] mx-auto px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
          {/* Left: Core Brand & Entry Gateway */}
          <div className="lg:col-span-6 space-y-6">
            <div className="text-xs font-semibold tracking-wide text-[#0B4EA2]">
              {copy.hero.kicker}
            </div>

            <h1
              className="font-display font-bold tracking-tight text-slate-900 leading-[1.1]"
              style={{
                fontSize: 'clamp(2.2rem, 3.8vw, 3.5rem)',
                textWrap: 'balance',
              }}
            >
              {copy.hero.headline}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              {copy.hero.subhead}
            </p>

            {/* Primary Entry Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => (user ? onNavigate('workspace') : onOpenAuth('resident'))}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0B4EA2] rounded-lg hover:bg-[#093D82] transition-colors whitespace-nowrap shadow-sm"
              >
                <LogIn className="w-4 h-4" />
                {user ? copy.actions.openWorkspace : copy.actions.signIn}
              </button>

              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:border-[#0B4EA2] hover:text-[#0B4EA2] transition-colors whitespace-nowrap"
              >
                {copy.actions.exploreMap}
                <ArrowRight className="w-4 h-4 text-[#0B4EA2]" />
              </button>
            </div>

            {/* Role Direct Entry Strip */}
            <div className="pt-5 border-t border-slate-200 space-y-3">
              <div className="text-xs font-medium text-slate-500">{t.roleHint}</div>
              <div className="grid sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    user?.role === 'resident' ? onNavigate('workspace') : onOpenAuth('resident')
                  }
                  className="flex items-center gap-2.5 px-4 py-3 text-left bg-slate-50 border border-slate-200 rounded-lg hover:border-[#0B4EA2] hover:bg-white transition-colors"
                >
                  <UserCheck className="w-4 h-4 text-[#0B4EA2] shrink-0" />
                  <span className="text-xs font-semibold text-slate-900 leading-tight">
                    {copy.hero.residentBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    user?.role === 'tourist' ? onNavigate('tourism') : onOpenAuth('tourist')
                  }
                  className="flex items-center gap-2.5 px-4 py-3 text-left bg-slate-50 border border-slate-200 rounded-lg hover:border-[#0B4EA2] hover:bg-white transition-colors"
                >
                  <Compass className="w-4 h-4 text-[#0B4EA2] shrink-0" />
                  <span className="text-xs font-semibold text-slate-900 leading-tight">
                    {copy.hero.touristBtn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    user?.role === 'government' ? onNavigate('workspace') : onOpenAuth('government')
                  }
                  className="flex items-center gap-2.5 px-4 py-3 text-left bg-slate-50 border border-slate-200 rounded-lg hover:border-[#0B4EA2] hover:bg-white transition-colors"
                >
                  <Building2 className="w-4 h-4 text-[#0B4EA2] shrink-0" />
                  <span className="text-xs font-semibold text-slate-900 leading-tight">
                    {copy.hero.govBtn}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: Dominant Visual Anchor */}
          <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm aspect-[16/10] lg:aspect-[4/3]">
            <img
              src="/src/assets/images/hero_kyzylorda_city_1796385171248.jpg"
              alt="Kyzylorda skyline along the Syr Darya river"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent flex items-end p-6">
              <div>
                <div className="text-xs text-sky-200 font-medium">{t.captionTitle}</div>
                <div className="text-sm font-semibold text-white mt-0.5">{t.captionSub}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <QajetTaxiSection language={language} />
    </div>
  );
};
