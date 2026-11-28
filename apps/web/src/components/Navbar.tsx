'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { apiClient } from '@cityfix/api-client';
import { Complaint } from '@cityfix/types';
import {
  BellIcon,
  ShieldIcon,
  SparklesIcon,
  AlertTriangleIcon,
} from '@cityfix/ui';

export default function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userRole, setUserRole] = useState<'citizen' | 'admin'>('citizen');
  const [signedInUser, setSignedInUser] = useState<{ username?: string; email: string } | null>(null);
  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  React.useEffect(() => {
    fetch('/api/admin/verify')
      .then(res => {
        if (res.ok) {
          setUserRole('admin');
          apiClient.setCurrentUserRole('admin');
        } else {
          setUserRole('citizen');
          apiClient.setCurrentUserRole('citizen');
        }
      })
      .catch(() => {
        setUserRole('citizen');
        apiClient.setCurrentUserRole('citizen');
      });

    fetch('/api/auth/me', { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (data?.authenticated && data.user) {
          setSignedInUser(data.user);
          apiClient.setCurrentUserProfile(data.user);
        } else {
          setSignedInUser(null);
        }
      })
      .catch(() => setSignedInUser(null));

    apiClient
      .getComplaints()
      .then(list => setRecentComplaints(list.slice(0, 4)))
      .catch(() => {});
  }, [pathname]);

  const handleCitizenLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      setSignedInUser(null);
      window.location.href = '/';
    } catch {}
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/report', label: 'Report Issue' },
    { href: '/ai-detect', label: 'AI Vision', highlight: true },
    { href: '/map', label: 'City Map' },
    { href: '/track', label: 'Track' },
    { href: '/analytics', label: 'Analytics' },
    { href: '/admin', label: 'Admin', adminOnly: true },
  ];

  return (
    <header className="sticky top-0 z-50 backdrop-blur-md bg-white/90 dark:bg-slate-950/90 border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Tagline */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
              <ShieldIcon size={22} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight text-slate-900 dark:text-white">
                  CITY<span className="text-teal-600 dark:text-teal-400">FIX</span>
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase rounded bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                  Civic AI
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                Your City. Your Voice. Your Impact.
              </p>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map(link => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 font-bold'
                      : link.highlight
                      ? 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40'
                      : link.adminOnly
                      ? 'text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    {link.highlight && <SparklesIcon size={14} className="text-indigo-500" />}
                    {link.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2">
            {/* APK Download */}
            <a
              href="/CityFix.apk"
              download="CityFix.apk"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all"
              title="Download Standalone Android APK"
            >
              <span>📱</span>
              <span className="hidden xl:inline">APK</span>
            </a>

            {/* Auth Actions: Sign Up / Log In or Signed-in User */}
            {signedInUser ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/dashboard"
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-teal-500/15 text-teal-600 dark:text-teal-300 border border-teal-500/30 max-w-[130px] truncate"
                  title={signedInUser.email}
                >
                  👤 @{signedInUser.username || signedInUser.email}
                </Link>
                <button
                  type="button"
                  onClick={handleCitizenLogout}
                  className="px-2 py-1.5 rounded-lg text-[11px] font-bold text-slate-500 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/signup"
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-all"
                >
                  Sign Up
                </Link>
                <Link
                  href="/login"
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold border bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-teal-500 transition-all"
                >
                  {userRole === 'admin' ? 'Admin' : 'Log In'}
                </Link>
              </div>
            )}

            {/* Live Pinned Alerts Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 relative"
                aria-label="Notifications"
              >
                <BellIcon size={18} />
                {recentComplaints.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Live Map Pins ({recentComplaints.length})
                    </span>
                    <Link
                      href="/map"
                      onClick={() => setShowNotifications(false)}
                      className="text-[10px] text-teal-600 font-semibold hover:underline"
                    >
                      Open Map →
                    </Link>
                  </div>
                  <div className="mt-2 space-y-2 text-xs">
                    {recentComplaints.length === 0 ? (
                      <p className="text-slate-500 dark:text-slate-400 text-[11px] py-3 text-center">
                        No active problems pinned on map right now.
                      </p>
                    ) : (
                      recentComplaints.map(c => (
                        <Link
                          key={c.id}
                          href="/map"
                          onClick={() => setShowNotifications(false)}
                          className="block p-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/40 border border-slate-100 dark:border-slate-700"
                        >
                          <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {c.title}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 text-[10px] mt-0.5 truncate">
                            {c.tracking_id} • {c.location?.address || 'Map Pin'}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Report CTA */}
            <Link
              href="/report"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-all"
            >
              <AlertTriangleIcon size={14} />
              Report
            </Link>

            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
            {navLinks.map(link => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 flex gap-2">
              <Link
                href="/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 flex items-center justify-center py-2.5 rounded-lg text-sm font-bold bg-indigo-600 text-white"
              >
                Sign Up
              </Link>
              <Link
                href="/report"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold bg-teal-600 text-white"
              >
                <AlertTriangleIcon size={16} />
                Report Issue
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
