import React, { useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { Card, Button } from '@cityfix/ui';

export default function SettingsView() {
  const [apiUrl, setApiUrl] = useState(apiClient.getServerUrl());
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    apiClient.setServerUrl(apiUrl);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-black text-white">CityFix Desktop Configuration</h1>
        <p className="text-xs text-slate-400">
          Connected to the shared Server-Side Databases (Problems DB & Separate Auth Credentials DB).
        </p>
      </div>

      <form onSubmit={handleSave}>
        <Card className="bg-slate-900 border-slate-800 p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Shared Backend Server API URL</label>
            <input
              type="text"
              value={apiUrl}
              onChange={e => setApiUrl(e.target.value)}
              className="w-full text-xs px-3.5 py-2.5 rounded-lg border border-slate-700 bg-slate-950 text-white font-mono"
            />
            <p className="text-[11px] text-slate-500">
              All platforms (Website, PC EXE, Android APK) share this server for live problem pins and login credentials.
            </p>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-800">
            {saved ? (
              <span className="text-xs font-bold text-teal-400">✓ Connected server URL updated!</span>
            ) : <span />}
            <Button type="submit" variant="primary" size="sm" className="bg-teal-600 hover:bg-teal-700 font-bold text-xs">
              Save Server URL
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
