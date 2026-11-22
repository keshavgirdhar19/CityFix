'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiClient } from '@cityfix/api-client';
import { ShieldIcon, Button, Card } from '@cityfix/ui';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [role, setRole] = useState<'citizen' | 'admin'>('citizen');

  // Citizen credentials (optional)
  const [citizenEmail, setCitizenEmail] = useState('citizen@cityfix.org');
  const [citizenPassword, setCitizenPassword] = useState('password123');

  // Admin credentials (required)
  const [adminUsername, setAdminUsername] = useState('admin');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get('role') === 'admin') {
      setRole('admin');
    }
  }, [searchParams]);

  const handleCitizenGuestContinue = () => {
    apiClient.setCurrentUserRole('citizen');
    router.push('/map');
  };

  const handleCitizenLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      apiClient.setCurrentUserRole('citizen');
      setLoading(false);
      router.push('/dashboard');
    }, 400);
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: adminUsername,
          password: adminPassword,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        apiClient.setCurrentUserRole('admin');
        sessionStorage.setItem('CITYFIX_ADMIN_AUTH', 'true');
        localStorage.setItem('CITYFIX_ADMIN_AUTH', 'true');
        router.push('/admin');
      } else {
        setAdminError(data.error || '❌ Invalid admin credentials. Server-side verification failed.');
      }
    } catch (err: any) {
      setAdminError('❌ Connection to server failed. Please check network.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-lg space-y-6 p-8 shadow-2xl border-slate-200 dark:border-slate-800">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-teal-600 to-indigo-600 flex items-center justify-center text-white mx-auto shadow-md">
            <ShieldIcon size={24} />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            CityFix Portals
          </h1>
          <p className="text-xs text-slate-500">
            Open civic access for citizens • Protected portal for municipal administrators
          </p>
        </div>

        {/* Portal Role Switcher */}
        <div className="grid grid-cols-2 gap-2 bg-slate-100 dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setRole('citizen');
              setAdminError(null);
            }}
            className={`py-2.5 px-3 text-xs font-black rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              role === 'citizen'
                ? 'bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-md'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>👥</span> Citizen Portal
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('admin');
              setAdminError(null);
            }}
            className={`py-2.5 px-3 text-xs font-black rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              role === 'admin'
                ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-md'
                : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>🛡️</span> Municipal Admin
          </button>
        </div>

        {/* CITIZEN PORTAL */}
        {role === 'citizen' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-slate-800 dark:text-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                <span>🟢</span> No Login Required for Citizens
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                As a citizen, you do <strong className="text-slate-900 dark:text-white">NOT need an account or password</strong> to explore the live city map, calculate safest routes, report road hazards, or remove fixed issues.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleCitizenGuestContinue}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-extrabold text-sm shadow-lg shadow-teal-500/20 transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
              >
                <span>🗺️</span> Continue as Citizen (No Login Required)
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
                <span className="flex-shrink mx-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Optional Citizen Login
                </span>
                <div className="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
              </div>

              <form onSubmit={handleCitizenLogin} className="space-y-3 pt-1">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    value={citizenEmail}
                    onChange={e => setCitizenEmail(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 mt-1"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Password (Optional)
                  </label>
                  <input
                    type="password"
                    value={citizenPassword}
                    onChange={e => setCitizenPassword(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 mt-1"
                  />
                </div>
                <Button
                  type="submit"
                  variant="outline"
                  loading={loading}
                  className="w-full text-xs font-bold py-2.5"
                >
                  Sign In to View Personal Dashboard & History
                </Button>
              </form>
            </div>
          </div>
        )}

        {/* ADMIN PORTAL */}
        {role === 'admin' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-slate-800 dark:text-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
                <span>🔒</span> Protected Municipal Administration Portal
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Authorized municipal commissioners and supervisors only. Valid username and password credentials are strictly required.
              </p>
            </div>

            {adminError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500 text-rose-500 dark:text-rose-400 text-xs font-bold animate-in shake">
                {adminError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Officer Username
                </label>
                <input
                  type="text"
                  required
                  placeholder="admin or admin@cityfix.gov.in"
                  value={adminUsername}
                  onChange={e => setAdminUsername(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 mt-1 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Administrative Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter administrator password..."
                  value={adminPassword}
                  onChange={e => setAdminPassword(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 mt-1"
                />
              </div>

              <Button
                type="submit"
                loading={loading}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white py-3 text-xs font-extrabold shadow-lg shadow-amber-600/20"
              >
                🔐 Authenticate & Open Admin Console
              </Button>
            </form>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[85vh] flex items-center justify-center text-slate-400 text-xs">Loading CityFix portals...</div>}>
      <LoginForm />
    </Suspense>
  );
}
