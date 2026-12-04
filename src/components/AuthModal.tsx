import React, { useState } from 'react';
import { Building2, Compass, ShieldCheck, UserCheck, X } from 'lucide-react';
import { DEPARTMENT_META } from '../data/kyzylordaData.ts';
import { UI_COPY } from '../i18n/translations.ts';
import type { AuthUser, DepartmentId, Language, UserRole } from '../types/city.ts';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  language: Language;
  initialRole?: UserRole;
  onAuthenticated: (user: AuthUser, token: string) => void;
}

const DEPARTMENTS: DepartmentId[] = [
  'administration',
  'service_109',
  'emergency',
  'transport',
  'housing_municipal',
  'infrastructure',
];

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  language,
  initialRole = 'resident',
  onAuthenticated,
}) => {
  const copy = UI_COPY[language];
  const [tab, setTab] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(initialRole);
  const [department, setDepartment] = useState<DepartmentId>('administration');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    setRole(initialRole);
  }, [initialRole]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint = tab === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        tab === 'register'
          ? {
              name,
              email,
              password,
              role,
              department: role === 'government' ? department : undefined,
              preferredLanguage: language,
            }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }
      onAuthenticated(data.user, data.token);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoRole: UserRole, demoDept?: DepartmentId) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: demoRole, department: demoDept }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Demo login failed.');
      }
      onAuthenticated(data.user, data.token);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[950] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden my-6">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{copy.auth.title}</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Kyzylorda Role-Based Civic & Municipal Access
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left Column: Standard Email & Password Auth */}
          <div className="lg:col-span-7 p-6 space-y-4">
            <div className="flex p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
                  tab === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {copy.auth.registerTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${
                  tab === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                {copy.auth.loginTab}
              </button>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {tab === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {copy.auth.nameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aidar Nurlanov"
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {copy.auth.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@qyzylorda.kz"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {copy.auth.passwordLabel}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
                />
              </div>

              {tab === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      {copy.auth.roleLabel}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'resident', label: copy.roles.resident, icon: UserCheck },
                          { id: 'tourist', label: copy.roles.tourist, icon: Compass },
                          { id: 'government', label: copy.roles.government, icon: Building2 },
                        ] as const
                      ).map((opt) => {
                        const Icon = opt.icon;
                        const active = role === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setRole(opt.id)}
                            className={`p-2.5 rounded-lg border text-left transition-colors ${
                              active
                                ? 'border-cyan-600 bg-cyan-50 text-cyan-950'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 mb-1 ${
                                active ? 'text-cyan-700' : 'text-slate-400'
                              }`}
                            />
                            <div className="text-xs font-semibold leading-tight">{opt.label}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {role === 'government' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        {copy.auth.departmentLabel}
                      </label>
                      <select
                        value={department}
                        onChange={(e) => setDepartment(e.target.value as DepartmentId)}
                        className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-cyan-600"
                      >
                        {DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {DEPARTMENT_META[dept].name[language]}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {loading
                  ? 'Authenticating...'
                  : tab === 'register'
                    ? copy.auth.submitRegister
                    : copy.auth.submitLogin}
              </button>
            </form>
          </div>

          {/* Right Column: Quick Role Demo Panel */}
          <div className="lg:col-span-5 p-6 bg-slate-50 space-y-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-700">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{copy.auth.demoTitle}</span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {copy.auth.demoSubtitle}
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('resident')}
                className="w-full text-left p-3 bg-white border border-slate-200 rounded-lg hover:border-cyan-600 transition-colors disabled:opacity-50"
              >
                <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                  <span>{copy.roles.resident}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  {copy.roles.residentDesc}
                </div>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin('tourist')}
                className="w-full text-left p-3 bg-white border border-slate-200 rounded-lg hover:border-cyan-600 transition-colors disabled:opacity-50"
              >
                <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
                  <span>{copy.roles.tourist}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                  {copy.roles.touristDesc}
                </div>
              </button>

              <div className="pt-2 border-t border-slate-200">
                <div className="text-[11px] font-semibold text-slate-600 mb-2 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>{copy.roles.government}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {DEPARTMENTS.map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      disabled={loading}
                      onClick={() => handleDemoLogin('government', dept)}
                      className="px-2.5 py-2 text-left text-[11px] font-semibold text-slate-800 bg-white border border-slate-200 rounded-md hover:border-cyan-600 hover:text-cyan-800 transition-colors truncate disabled:opacity-50"
                    >
                      {DEPARTMENT_META[dept].shortName[language]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
