import React, { useEffect, useState } from 'react';
import {
  Globe,
  Menu,
  Navigation,
  X,
} from 'lucide-react';
import { AI109Module } from './components/AI109Module.tsx';
import { AIAssistantDrawer } from './components/AIAssistantDrawer.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { CityMap } from './components/CityMap.tsx';
import { HomeLanding } from './components/HomeLanding.tsx';
import { MissingChildAlertBanner } from './components/MissingChildAlertBanner.tsx';
import { MobilityModule } from './components/MobilityModule.tsx';
import { PartnerTaxiModal } from './components/PartnerTaxiModal.tsx';
import { ResidentDashboard } from './components/ResidentDashboard.tsx';
import { SuperAdminBar, type SuperAdminViewTarget } from './components/SuperAdminBar.tsx';
import { TourismModule } from './components/TourismModule.tsx';
import { DEPARTMENT_META } from './data/kyzylordaData.ts';
import { getQajetTaxiUrl } from './data/qajetTaxi.ts';
import { UI_COPY } from './i18n/translations.ts';
import type {
  AuthUser,
  CameraIncident,
  ComplaintRecord,
  EmergencyAlert,
  EmergencyThresholds,
  Language,
  MissingChildCase,
  NotificationItem,
  UserRole,
} from './types/city.ts';

type ActiveView = 'home' | 'map' | 'mobility' | 'ai109' | 'tourism' | 'workspace';

export default function App() {
  const [language, setLanguage] = useState<Language>('kk');
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth state held strictly in React memory (never localStorage)
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [superAdminUser, setSuperAdminUser] = useState<AuthUser | null>(null);
  const [superAdminToken, setSuperAdminToken] = useState<string | null>(null);
  const [switchingRole, setSwitchingRole] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialRole, setAuthInitialRole] = useState<UserRole>('resident');

  // Partner Taxi modal state
  const [taxiModalOpen, setTaxiModalOpen] = useState(false);
  const [taxiDest, setTaxiDest] = useState<{ name: string; lat: number; lng: number } | null>(null);

  // City Data State
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [cameraIncidents, setCameraIncidents] = useState<CameraIncident[]>([]);
  const [emergencyAlerts, setEmergencyAlerts] = useState<EmergencyAlert[]>([]);
  const [emergencyThresholds, setEmergencyThresholds] = useState<EmergencyThresholds>({
    warningWaterLevelMeters: 4.5,
    criticalWaterLevelMeters: 5.2,
    airQualityWarningAqi: 120,
    updatedAt: '',
    updatedBy: 'Emergency Department',
  });
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [missingChildCases, setMissingChildCases] = useState<MissingChildCase[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const copy = UI_COPY[language];

  const refreshMissingChildCases = (authToken: string | null) => {
    const headers: Record<string, string> = {};
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    fetch('/api/missing-child', { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.cases)) {
          setMissingChildCases(data.cases);
        }
      })
      .catch((err) => {
        console.error('Failed to load missing child cases:', err);
      });
  };

  useEffect(() => {
    let active = true;
    fetch('/api/city/overview')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setComplaints(data.complaints || []);
        setCameraIncidents(data.cameraIncidents || []);
        setEmergencyAlerts(data.emergencyAlerts || []);
        if (data.emergencyThresholds) setEmergencyThresholds(data.emergencyThresholds);
        setNotifications(data.notifications || []);
      })
      .catch((err) => {
        console.error('Failed to load city data:', err);
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    refreshMissingChildCases(token);
  }, [token, user?.id]);

  const handleAuthenticated = (nextUser: AuthUser, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    if (nextUser.isSuperAdmin) {
      setSuperAdminUser(nextUser);
      setSuperAdminToken(nextToken);
    } else {
      setSuperAdminUser(null);
      setSuperAdminToken(null);
    }
    if (nextUser.preferredLanguage) {
      setLanguage(nextUser.preferredLanguage);
    }
    if (nextUser.role === 'tourist') {
      setActiveView('tourism');
    } else {
      setActiveView('workspace');
    }
  };

  const handleSuperAdminSwitch = async (target: SuperAdminViewTarget) => {
    if (!superAdminUser || !superAdminToken) return;
    if (target === 'self') {
      setUser(superAdminUser);
      setToken(superAdminToken);
      setActiveView('workspace');
      return;
    }

    const payload =
      target === 'resident' || target === 'tourist'
        ? { role: target }
        : { role: 'government' as const, department: target };

    setSwitchingRole(true);
    try {
      const res = await fetch('/api/admin/view-as', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${superAdminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) return;
      setUser(data.user);
      setToken(data.token);
      setActiveView(data.user.role === 'tourist' ? 'tourism' : 'workspace');
    } finally {
      setSwitchingRole(false);
    }
  };

  const handleSignOut = () => {
    setUser(null);
    setToken(null);
    setSuperAdminUser(null);
    setSuperAdminToken(null);
    if (activeView === 'workspace') {
      setActiveView('home');
    }
  };

  const openAuthForRole = (preferredRole: UserRole) => {
    setAuthInitialRole(preferredRole);
    setAuthModalOpen(true);
  };

  const openPartnerTaxi = (dest?: { name: string; lat: number; lng: number }) => {
    setTaxiDest(dest || null);
    setTaxiModalOpen(true);
  };

  const navigateTo = (view: ActiveView) => {
    setMobileMenuOpen(false);
    if (view === 'workspace' && !user) {
      openAuthForRole('resident');
      return;
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Official Institutional Accent Ribbon */}
      <div className="h-1 bg-gradient-to-r from-[#0077C8] via-[#0B4EA2] to-[#C8962E]" />

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white text-slate-900 border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="text-base sm:text-lg font-display font-bold tracking-tight text-[#0B4EA2] whitespace-nowrap shrink-0 text-left hover:text-[#093D82] transition-colors"
          >
            {copy.brand}
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
            {(
              [
                { id: 'map', label: copy.nav.cityMap },
                { id: 'mobility', label: copy.nav.mobility },
                { id: 'ai109', label: copy.nav.ai109 },
                { id: 'tourism', label: copy.nav.tourism },
                { id: 'workspace', label: copy.nav.workspace },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors border-b-2 ${
                  activeView === item.id
                    ? 'text-[#0B4EA2] border-[#0B4EA2] font-semibold'
                    : 'border-transparent hover:text-[#0B4EA2] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B4EA2] rounded-lg hover:bg-[#093D82] transition-colors whitespace-nowrap shrink-0"
              >
                {copy.actions.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthForRole('resident')}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B4EA2] rounded-lg hover:bg-[#093D82] transition-colors whitespace-nowrap shrink-0"
              >
                {copy.actions.signIn}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 text-slate-600 hover:text-[#0B4EA2]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden px-6 pb-4 pt-2 border-t border-slate-200 bg-white space-y-2">
            {(
              [
                { id: 'map', label: copy.nav.cityMap },
                { id: 'mobility', label: copy.nav.mobility },
                { id: 'ai109', label: copy.nav.ai109 },
                { id: 'tourism', label: copy.nav.tourism },
                { id: 'workspace', label: copy.nav.workspace },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className="block w-full text-left py-2 text-sm font-medium text-slate-700 hover:text-[#0B4EA2]"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Super Admin Amber Role Switcher & SQLite Stats Bar */}
      {superAdminUser && superAdminToken && user && (
        <SuperAdminBar
          language={language}
          currentUser={user}
          superAdminUser={superAdminUser}
          superAdminToken={superAdminToken}
          switching={switchingRole}
          statsRefreshKey={`${complaints.length}-${cameraIncidents.length}-${emergencyAlerts.length}`}
          onSwitchView={handleSuperAdminSwitch}
        />
      )}

      {/* Compact Utility & Language Toolbar below Header */}
      <div className="bg-slate-50 border-b border-slate-200 text-slate-600">
        <div className="max-w-[1440px] mx-auto px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {user ? (
              <span>
                {user.name} ·{' '}
                <strong className="text-slate-900 font-semibold">
                  {user.role === 'government' && user.department
                    ? DEPARTMENT_META[user.department].name[language]
                    : copy.roles[user.role]}
                </strong>
              </span>
            ) : (
              <span>Kyzylorda, Kazakhstan · 44.8488° N, 65.4893° E</span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <a
              href={getQajetTaxiUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#0B4EA2] hover:text-[#093D82] font-semibold whitespace-nowrap transition-transform duration-150 active:scale-[0.98]"
            >
              <Navigation className="w-3.5 h-3.5" />
              {copy.actions.orderTaxi}
            </a>

            <div className="flex items-center gap-1 bg-white border border-slate-200 p-0.5 rounded-md">
              <Globe className="w-3.5 h-3.5 text-slate-400 mx-1.5" />
              {(['kk', 'ru', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors ${
                    language === lang
                      ? 'bg-[#0B4EA2] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Red Zone Alert Banner for Approved Active Missing Child Cases */}
      <MissingChildAlertBanner
        language={language}
        user={user}
        token={token}
        cases={missingChildCases}
        onRequireAuth={() => openAuthForRole('resident')}
        onSightingSubmitted={() => refreshMissingChildCases(token)}
      />

      {/* Main Content */}
      <main className="flex-1">
        {activeView === 'home' && (
          <HomeLanding
            language={language}
            user={user}
            loadingData={loadingData}
            complaints={complaints}
            cameraIncidents={cameraIncidents}
            emergencyAlerts={emergencyAlerts}
            emergencyThresholds={emergencyThresholds}
            onNavigate={navigateTo}
            onOpenAuth={openAuthForRole}
            onOrderTaxi={openPartnerTaxi}
          />
        )}

        {activeView === 'map' && (
          <div className="max-w-[1440px] mx-auto px-6 py-8 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{copy.nav.cityMap}</h2>
                <p className="text-sm text-slate-600">
                  Interactive 2D OpenStreetMap and 3D Kyzylorda Digital Twin with searchable streets,
                  clustered 109 tickets, transit corridors, and emergency layers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openPartnerTaxi()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B4EA2] rounded-lg hover:bg-[#093D82] transition-colors"
              >
                <Navigation className="w-3.5 h-3.5" />
                {copy.actions.orderTaxi}
              </button>
            </div>
            <CityMap
              language={language}
              complaints={complaints}
              cameraIncidents={cameraIncidents}
              emergencyAlerts={emergencyAlerts}
              onOrderTaxiTo={(place) => openPartnerTaxi(place)}
              heightClass="h-[420px]"
            />
          </div>
        )}

        {activeView === 'mobility' && (
          <div className="max-w-[1440px] mx-auto px-6 py-8">
            <MobilityModule
              language={language}
              complaints={complaints}
              cameraIncidents={cameraIncidents}
              emergencyAlerts={emergencyAlerts}
              onOrderTaxi={openPartnerTaxi}
            />
          </div>
        )}

        {activeView === 'ai109' && (
          <div className="max-w-[1440px] mx-auto px-6 py-8">
            <AI109Module
              language={language}
              user={user}
              token={token}
              complaints={complaints}
              cameraIncidents={cameraIncidents}
              emergencyAlerts={emergencyAlerts}
              onComplaintsUpdated={setComplaints}
              onRequireAuth={() => openAuthForRole('resident')}
              onOrderTaxiTo={(place) => openPartnerTaxi(place)}
            />
          </div>
        )}

        {activeView === 'tourism' && (
          <div className="max-w-[1440px] mx-auto px-6 py-8">
            <TourismModule
              language={language}
              complaints={complaints}
              cameraIncidents={cameraIncidents}
              emergencyAlerts={emergencyAlerts}
              onOrderTaxi={openPartnerTaxi}
            />
          </div>
        )}

        {activeView === 'workspace' && user && (
          <div className="max-w-[1440px] mx-auto px-6 py-8">
            {user.role === 'resident' && (
              <ResidentDashboard
                language={language}
                user={user}
                token={token}
                complaints={complaints}
                cameraIncidents={cameraIncidents}
                emergencyAlerts={emergencyAlerts}
                notifications={notifications}
                missingChildCases={missingChildCases}
                onMissingChildUpdated={setMissingChildCases}
                onGoTo109={() => navigateTo('ai109')}
                onGoToMap={() => navigateTo('map')}
                onGoToMobility={() => navigateTo('mobility')}
                onOrderTaxi={openPartnerTaxi}
              />
            )}

            {user.role === 'tourist' && (
              <TourismModule
                language={language}
                complaints={complaints}
                cameraIncidents={cameraIncidents}
                emergencyAlerts={emergencyAlerts}
                onOrderTaxi={openPartnerTaxi}
              />
            )}

            {user.role === 'government' && token && (
              <AdminDashboard
                key={user.id}
                language={language}
                user={user}
                token={token}
                complaints={complaints}
                cameraIncidents={cameraIncidents}
                emergencyAlerts={emergencyAlerts}
                emergencyThresholds={emergencyThresholds}
                missingChildCases={missingChildCases}
                onComplaintsUpdated={setComplaints}
                onCameraIncidentsUpdated={setCameraIncidents}
                onThresholdsUpdated={setEmergencyThresholds}
                onAlertsUpdated={setEmergencyAlerts}
                onMissingChildUpdated={setMissingChildCases}
                onNotificationsUpdated={setNotifications}
              />
            )}
          </div>
        )}
      </main>

      {/* Quiet Official Footer */}
      <footer
        className={`bg-slate-50 text-slate-500 border-t border-slate-200 ${
          activeView === 'home' ? 'mt-0' : 'mt-12'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div>
            <span className="font-semibold text-slate-900">QYZYLORDA SMART AI</span> · One City, One
            Map, One Intelligent Digital Ecosystem
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>109 Unified Civic Service</span>
            <span aria-hidden="true">·</span>
            <span>Qajet Taxi Official Mobility Partner</span>
            <span aria-hidden="true">·</span>
            <span>Simulated telemetry clearly labeled</span>
          </div>
        </div>
      </footer>

      {/* Modals & Persistent Multilingual AI Assistant */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        language={language}
        initialRole={authInitialRole}
        onAuthenticated={handleAuthenticated}
      />

      <PartnerTaxiModal
        open={taxiModalOpen}
        onClose={() => setTaxiModalOpen(false)}
        language={language}
        initialDestination={taxiDest}
      />

      <AIAssistantDrawer language={language} role={user?.role || 'resident'} />
    </div>
  );
}
