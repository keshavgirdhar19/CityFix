import React, { useState, useEffect } from 'react';
import {
  ShieldIcon,
  SparklesIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  BellIcon,
  RefreshCwIcon,
} from '@cityfix/ui';

import OverviewView from './views/OverviewView';
import ReportingView from './views/ReportingView';
import AIDetectView from './views/AIDetectView';
import CityMapView from './views/CityMapView';
import CommunityView from './views/CommunityView';
import LeaderboardView from './views/LeaderboardView';
import AnalyticsView from './views/AnalyticsView';
import NotificationsView from './views/NotificationsView';
import TransparencyView from './views/TransparencyView';
import OfflineDraftsView from './views/OfflineDraftsView';
import SettingsView from './views/SettingsView';
import AccountView from './views/AccountView';

export type DesktopNavId =
  | 'overview'
  | 'reporting'
  | 'ai_detect'
  | 'city_map'
  | 'community'
  | 'leaderboard'
  | 'analytics'
  | 'notifications'
  | 'transparency'
  | 'drafts'
  | 'account'
  | 'settings';

export default function App() {
  const [activeView, setActiveView] = useState<DesktopNavId>('overview');
  const [isOnline, setIsOnline] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleNavClick = (id: DesktopNavId) => {
    setActiveView(id);
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: <ShieldIcon size={18} /> },
    { id: 'reporting', label: 'Issue Reporting', icon: <AlertTriangleIcon size={18} /> },
    { id: 'ai_detect', label: 'AI Detection', icon: <SparklesIcon size={18} />, highlight: true },
    { id: 'city_map', label: 'City Map', icon: <MapPinIcon size={18} /> },
    { id: 'drafts', label: 'Offline SQLite Drafts', icon: <ClockIcon size={18} />, badge: 'Local' },
    { id: 'community', label: 'Community', icon: <ShieldIcon size={18} /> },
    { id: 'leaderboard', label: 'Leaderboard', icon: <SparklesIcon size={18} /> },
    { id: 'analytics', label: 'Analytics', icon: <CheckCircleIcon size={18} /> },
    { id: 'notifications', label: 'Notifications', icon: <BellIcon size={18} /> },
    { id: 'transparency', label: 'Transparency', icon: <ShieldIcon size={18} /> },
    { id: 'account', label: 'Citizen Sign Up / Login', icon: <ShieldIcon size={18} /> },
    { id: 'settings', label: 'Settings', icon: <RefreshCwIcon size={18} /> },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* 1. PERSISTENT LEFT SIDEBAR */}
      <aside
        className={`flex flex-col border-r border-slate-800/80 bg-slate-900 transition-all duration-200 z-30 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {/* Brand */}
        <div className="flex h-14 items-center justify-between px-4 border-b border-slate-800/80">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white font-bold shadow-md shadow-teal-500/20">
                <ShieldIcon size={18} />
              </div>
              <div>
                <span className="font-extrabold text-base tracking-tight text-white">
                  CITY<span className="text-teal-400">FIX</span>
                </span>
                <span className="ml-1.5 px-1 py-0.2 rounded bg-teal-500/20 text-[9px] font-mono text-teal-300 font-bold">
                  DESKTOP
                </span>
              </div>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 text-xs"
            title="Toggle Sidebar"
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 space-y-1 p-2 overflow-y-auto">
          {navItems.map(item => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id as DesktopNavId)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-teal-600/20 text-teal-300 border border-teal-500/30 font-bold'
                    : item.highlight
                    ? 'text-indigo-400 hover:bg-indigo-950/40'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
                title={item.label}
              >
                <span className={isActive ? 'text-teal-400' : 'text-slate-400'}>
                  {item.icon}
                </span>
                {!sidebarCollapsed && (
                  <div className="flex flex-1 items-center justify-between">
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono font-bold">
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Badge / Bottom Bar */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/40">
          {!sidebarCollapsed ? (
            <div className="flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-slate-200">Citizen Station</p>
                <p className="text-[10px] text-teal-400">Verified Citizen</p>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" title="Connected" />
            </div>
          ) : (
            <div className="flex justify-center">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            </div>
          )}
        </div>
      </aside>

      {/* 2. MAIN APP CONTENT AREA */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Status Bar */}
        <header className="flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900/90 px-6">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {activeView.replace('_', ' ')}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Online / Offline Sync Indicator */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-950 border border-slate-800">
              <span
                className={`w-2 h-2 rounded-full ${
                  isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
                }`}
              />
              <span className="text-slate-300 text-[11px]">
                {isOnline ? 'Central Cloud: Connected' : 'Offline Mode (SQLite Active)'}
              </span>
            </div>

            <button
              onClick={() => setActiveView('drafts')}
              className="text-xs font-bold px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-teal-400 border border-slate-700"
            >
              Sync Queue
            </button>
          </div>
        </header>

        {/* Dynamic View Container */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-950">
          {activeView === 'overview' && <OverviewView onNavigate={v => setActiveView(v as any)} />}
          {activeView === 'reporting' && <ReportingView onNavigate={v => setActiveView(v as any)} />}
          {activeView === 'ai_detect' && <AIDetectView onNavigate={v => setActiveView(v as any)} />}
          {activeView === 'city_map' && <CityMapView />}
          {activeView === 'community' && <CommunityView />}
          {activeView === 'leaderboard' && <LeaderboardView />}
          {activeView === 'analytics' && <AnalyticsView />}
          {activeView === 'notifications' && <NotificationsView />}
          {activeView === 'transparency' && <TransparencyView />}
          {activeView === 'drafts' && <OfflineDraftsView onNavigate={v => setActiveView(v as any)} />}
          {activeView === 'account' && <AccountView />}
          {activeView === 'settings' && <SettingsView />}
        </main>
      </div>
    </div>
  );
}
