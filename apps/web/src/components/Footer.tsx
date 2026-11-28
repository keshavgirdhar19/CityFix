import React from 'react';
import Link from 'next/link';
import { ShieldIcon } from '@cityfix/ui';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-12 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white">
                <ShieldIcon size={18} />
              </div>
              <span className="font-extrabold text-lg text-slate-900 dark:text-white">
                CITY<span className="text-teal-600">FIX</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Your City. Your Voice. Your Impact.
              <br />
              Next-generation civic management ecosystem bridging citizens, artificial intelligence, and municipal governance.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Citizen Services
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link href="/report" className="hover:text-teal-600">Report an Issue</Link></li>
              <li><Link href="/ai-detect" className="hover:text-teal-600">AI Vision Diagnostic</Link></li>
              <li><Link href="/track" className="hover:text-teal-600">Track Complaint</Link></li>
              <li><Link href="/map" className="hover:text-teal-600">Live City GIS Map</Link></li>
              <li><Link href="/leaderboard" className="hover:text-teal-600">Community Leaderboard</Link></li>
            </ul>
          </div>

          {/* Governance & Operations */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Governance & Proof
            </h4>
            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <li><Link href="/admin" className="hover:text-teal-600">Administrator Console</Link></li>
              <li><Link href="/transparency" className="hover:text-teal-600">Municipal Transparency</Link></li>
              <li><Link href="/analytics" className="hover:text-teal-600">Analytics Scorecard</Link></li>
              <li><Link href="/initiatives" className="hover:text-teal-600">Community Drives</Link></li>
            </ul>
          </div>

          {/* Emergency & Municipal Contact */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">
              Emergency Numbers
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li><span className="font-semibold text-slate-900 dark:text-slate-200">Municipal Control:</span> 155304</li>
              <li><span className="font-semibold text-slate-900 dark:text-slate-200">Disaster Management:</span> 1077</li>
              <li><span className="font-semibold text-slate-900 dark:text-slate-200">Fire Emergency:</span> 101</li>
              <li><span className="font-semibold text-slate-900 dark:text-slate-200">Jal Board Helpline:</span> 1916</li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} CityFix Civic Technology Platform. All rights reserved.</p>
          <p className="mt-2 sm:mt-0">Powered by Google Gemini 2.0 / 1.5 & Supabase</p>
        </div>
      </div>
    </footer>
  );
}
