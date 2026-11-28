'use client';

import React, { useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { Card, Button } from '@cityfix/ui';

export default function SettingsPage() {
  const user = apiClient.getCurrentUser();
  const [username, setUsername] = useState(user.username || 'guest_citizen');
  const [email] = useState(user.email || 'guest@cityfix.org');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    apiClient.setCurrentUserProfile({ username });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          Citizen Preferences & Settings
        </h1>
        <p className="text-xs text-slate-500">
          Configure your profile username, notification settings, and preferred language.
        </p>
      </div>

      <form onSubmit={handleSave}>
        <Card className="space-y-5 p-6">
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-mono"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Registered Email
            </label>
            <input
              type="email"
              disabled
              value={email}
              className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Preferred Language / भाषा चयन
            </label>
            <div className="flex gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="lang"
                  checked={language === 'en'}
                  onChange={() => setLanguage('en')}
                />
                English (Default)
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="lang"
                  checked={language === 'hi'}
                  onChange={() => setLanguage('hi')}
                />
                हिन्दी (Hindi)
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Real-Time Issue Alerts
              </p>
              <p className="text-[11px] text-slate-500">
                Receive notifications when reported problems are updated.
              </p>
            </div>
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={e => setSmsAlerts(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
            {saved ? (
              <span className="text-xs font-bold text-teal-600">
                ✓ Preferences saved cleanly!
              </span>
            ) : <span />}
            <Button type="submit" variant="primary" size="sm" className="bg-teal-600 hover:bg-teal-700 font-bold text-xs">
              Save Preferences
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
