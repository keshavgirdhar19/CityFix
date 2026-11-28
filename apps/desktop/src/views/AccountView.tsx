import React, { useState, useEffect } from 'react';
import { apiClient } from '@cityfix/api-client';
import { ShieldIcon, Card, Button } from '@cityfix/ui';

export default function AccountView() {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState(apiClient.getCurrentUser());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setCurrentUser(apiClient.getCurrentUser());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setLoading(true);

    try {
      if (mode === 'signup') {
        const user = await apiClient.signupCitizen({
          email: email.trim(),
          username: username.trim().toLowerCase(),
          password,
        });
        setCurrentUser(user);
        setStatusMsg(`✅ Account @${user.username} created in shared Server Auth DB!`);
      } else {
        const user = await apiClient.loginCitizen(username.trim(), password);
        setCurrentUser(user);
        setStatusMsg(`✅ Signed in as @${user.username}!`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not reach shared server Auth DB.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <Card className="bg-slate-900/90 border-slate-800 p-6 space-y-5 text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-white">
            <ShieldIcon size={20} />
          </div>
          <div>
            <h2 className="text-lg font-black">Citizen Account (Server Auth DB)</h2>
            <p className="text-xs text-slate-400">
              Active User: <strong className="text-teal-400">@{currentUser.username || 'guest_citizen'}</strong> ({currentUser.email})
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => { setMode('signup'); setErrorMsg(null); setStatusMsg(null); }}
            className={`py-2 rounded-lg text-xs font-bold ${mode === 'signup' ? 'bg-teal-600 text-white' : 'text-slate-400'}`}
          >
            Sign Up
          </button>
          <button
            type="button"
            onClick={() => { setMode('login'); setErrorMsg(null); setStatusMsg(null); }}
            className={`py-2 rounded-lg text-xs font-bold ${mode === 'login' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
          >
            Log In
          </button>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500 text-emerald-300 text-xs font-bold">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500 text-rose-300 text-xs font-bold">
            ❌ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label className="text-xs font-bold text-slate-300">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full mt-1 px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-teal-500"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-300">
              {mode === 'signup' ? 'Username *' : 'Username or Email *'}
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder={mode === 'signup' ? 'choose_username' : 'username or you@example.com'}
              className="w-full mt-1 px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300">Password *</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full mt-1 px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-teal-500"
            />
          </div>

          <Button
            type="submit"
            loading={loading}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold py-2.5"
          >
            {mode === 'signup' ? 'Sign Up' : 'Log In'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
