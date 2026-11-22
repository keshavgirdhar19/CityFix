import React, { useState } from 'react';
import { Card, Button } from '@cityfix/ui';

export default function SettingsView() {
  const [apiUrl, setApiUrl] = useState('http://localhost:3000/api');
  const [sqlitePath, setSqlitePath] = useState('cityfix_offline.db');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-black text-white">CityFix Desktop Configuration</h1>
        <p className="text-xs text-slate-400">Manage offline SQLite persistence, API endpoints, and interface display.</p>
      </div>

      <form onSubmit={handleSave}>
        <Card className="bg-slate-900 border-slate-800 p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Central Cloud API Server</label>
            <input
              type="text"
              value={apiUrl}
              onChange={e => setApiUrl(e.target.value)}
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-white font-mono"
            />
            <p className="text-[11px] text-slate-500">Shared backend API endpoint serving both Web and Desktop applications.</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Offline SQLite Database Target</label>
            <input
              type="text"
              disabled
              value={sqlitePath}
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-800 bg-slate-950/50 text-slate-400 font-mono"
            />
            <p className="text-[11px] text-slate-500">Embedded Rust rusqlite storage file for zero-latency local drafts.</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Desktop Theme</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-xs text-slate-300 font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="theme"
                  checked={theme === 'dark'}
                  onChange={() => setTheme('dark')}
                />
                Dark Mode (Recommended)
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300 font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="theme"
                  checked={theme === 'light'}
                  onChange={() => setTheme('light')}
                />
                Light Mode
              </label>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-800">
            {saved ? (
              <span className="text-xs font-bold text-teal-400">✓ Settings saved!</span>
            ) : <span />}
            <Button type="submit" variant="primary" size="sm" className="bg-teal-600 hover:bg-teal-700 font-bold text-xs">
              Save Desktop Configuration
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
