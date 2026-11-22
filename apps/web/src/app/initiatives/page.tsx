'use client';

import React, { useEffect, useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { CommunityInitiative } from '@cityfix/types';
import { formatDate } from '@cityfix/shared';
import {
  CheckCircleIcon,
  SparklesIcon,
  MapPinIcon,
  Card,
  Button,
} from '@cityfix/ui';

export default function InitiativesPage() {
  const [initiatives, setInitiatives] = useState<CommunityInitiative[]>([]);
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiClient.getInitiatives().then(data => setInitiatives(data));
  }, []);

  const handleRegister = async (initId: string) => {
    setLoading(true);
    const success = await apiClient.registerForInitiative(initId);
    if (success) {
      setRegisteredIds(prev => [...prev, initId]);
      alert('You have successfully registered as a volunteer! +150 civic karma points credited upon attendance.');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
          <SparklesIcon size={12} />
          Civic Action & Community Mobilization
        </div>
        <h1 className="text-3xl font-black text-slate-900 dark:text-white mt-1">
          Community Initiatives & Cleanup Drives
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Join forces with municipal workers and fellow neighbors. Participate in neighborhood cleanups, tree plantations, and accessibility audits.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {initiatives.map(item => {
          const isRegistered = registeredIds.includes(item.id);
          return (
            <Card key={item.id} className="space-y-4 p-5">
              {item.image_url && (
                <div className="h-48 w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2.5 py-1 rounded">
                  {item.category}
                </span>
                <span className="text-xs font-bold text-amber-600 flex items-center gap-1">
                  ★ Earn +{item.points_reward} Karma
                </span>
              </div>

              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                  <MapPinIcon size={14} className="text-teal-600" />
                  {item.location_name} • {item.ward}
                </p>
              </div>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.description}
              </p>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800 flex items-center justify-between text-xs">
                <div>
                  <span className="text-slate-400">Date & Time: </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {formatDate(item.event_date)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Volunteers: </span>
                  <span className="font-bold text-teal-600">
                    {item.registered_volunteers} / {item.target_volunteers}
                  </span>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  variant="primary"
                  onClick={() => handleRegister(item.id)}
                  disabled={isRegistered || loading}
                  className={`w-full text-xs font-bold ${
                    isRegistered ? 'bg-emerald-600' : 'bg-teal-600 hover:bg-teal-700'
                  }`}
                >
                  {isRegistered ? 'Registered as Volunteer ✓' : 'Register as Volunteer'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
