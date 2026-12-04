import React, { useEffect, useState } from 'react';
import { Database, RotateCcw, Shield } from 'lucide-react';
import { DEPARTMENT_META } from '../data/kyzylordaData.ts';
import type { AuthUser, DbStats, DepartmentId, Language } from '../types/city.ts';

export type SuperAdminViewTarget = 'self' | 'resident' | 'tourist' | DepartmentId;

interface SuperAdminBarProps {
  language: Language;
  currentUser: AuthUser;
  superAdminUser: AuthUser;
  superAdminToken: string;
  switching: boolean;
  statsRefreshKey: string;
  onSwitchView: (target: SuperAdminViewTarget) => void;
}

const DEPARTMENTS: DepartmentId[] = [
  'administration',
  'service_109',
  'emergency',
  'transport',
  'housing_municipal',
  'infrastructure',
];

const BAR_COPY: Record<
  Language,
  {
    badge: string;
    viewAs: string;
    ownCabinet: string;
    resident: string;
    tourist: string;
    backToOwn: string;
    dbLabel: string;
    users: string;
    complaints: string;
    cameras: string;
  }
> = {
  kk: {
    badge: 'Супер Админ',
    viewAs: 'Көрініс',
    ownCabinet: 'Өз кабинетім',
    resident: 'Тұрғын',
    tourist: 'Турист',
    backToOwn: 'Өз кабинетім',
    dbLabel: 'База',
    users: 'қолданушы',
    complaints: 'өтініш',
    cameras: 'камера оқиғасы',
  },
  ru: {
    badge: 'Супер Админ',
    viewAs: 'Режим',
    ownCabinet: 'Мой кабинет',
    resident: 'Житель',
    tourist: 'Турист',
    backToOwn: 'Мой кабинет',
    dbLabel: 'База',
    users: 'польз.',
    complaints: 'заявок',
    cameras: 'событий камер',
  },
  en: {
    badge: 'Super Admin',
    viewAs: 'View as',
    ownCabinet: 'My Workspace',
    resident: 'Resident',
    tourist: 'Tourist',
    backToOwn: 'My Workspace',
    dbLabel: 'DB',
    users: 'users',
    complaints: 'tickets',
    cameras: 'camera events',
  },
};

export const SuperAdminBar: React.FC<SuperAdminBarProps> = ({
  language,
  currentUser,
  superAdminUser,
  superAdminToken,
  switching,
  statsRefreshKey,
  onSwitchView,
}) => {
  const t = BAR_COPY[language];
  const [stats, setStats] = useState<DbStats | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/db-stats', {
      headers: { Authorization: `Bearer ${superAdminToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: DbStats | null) => {
        if (active && data) setStats(data);
      })
      .catch(() => {
        // Ignore transient network errors
      });
    return () => {
      active = false;
    };
  }, [superAdminToken, statsRefreshKey]);

  const isImpersonating = currentUser.id !== superAdminUser.id;
  const activeValue: SuperAdminViewTarget = !isImpersonating
    ? 'self'
    : currentUser.role === 'resident'
      ? 'resident'
      : currentUser.role === 'tourist'
        ? 'tourist'
        : currentUser.department || 'administration';

  return (
    <div className="bg-amber-400 text-slate-950 border-b border-amber-500">
      <div className="max-w-[1440px] mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 font-bold whitespace-nowrap">
            <Shield className="w-3.5 h-3.5 shrink-0" />
            {t.badge}
          </span>

          <label className="inline-flex items-center gap-1.5">
            <span className="font-medium text-slate-900/80 whitespace-nowrap">{t.viewAs}:</span>
            <select
              value={activeValue}
              disabled={switching}
              onChange={(e) => onSwitchView(e.target.value as SuperAdminViewTarget)}
              className="px-2.5 py-1 text-xs font-semibold bg-amber-100 text-slate-950 border border-amber-600/40 rounded-md focus:outline-none focus:border-slate-900 disabled:opacity-60"
            >
              <option value="self">{t.ownCabinet}</option>
              <option value="resident">{t.resident}</option>
              <option value="tourist">{t.tourist}</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {DEPARTMENT_META[dept].shortName[language]}
                </option>
              ))}
            </select>
          </label>

          {isImpersonating && (
            <button
              type="button"
              disabled={switching}
              onClick={() => onSwitchView('self')}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-slate-950 text-amber-300 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <RotateCcw className="w-3 h-3" />
              {t.backToOwn}
            </button>
          )}
        </div>

        {stats && (
          <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[11px] font-semibold text-slate-900">
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>
              {t.dbLabel}: {stats.engine} · {stats.users} {t.users} · {stats.complaints}{' '}
              {t.complaints} · {stats.camera_incidents} {t.cameras}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
