import React, { useEffect, useState } from 'react';
import { apiClient } from '@cityfix/api-client';
import { CommunityInitiative } from '@cityfix/types';
import { formatDate } from '@cityfix/shared';
import { SparklesIcon, MapPinIcon, Card, Button } from '@cityfix/ui';

export default function CommunityView() {
  const [initiatives, setInitiatives] = useState<CommunityInitiative[]>([]);

  useEffect(() => {
    apiClient.getInitiatives().then(res => setInitiatives(res));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Community Drives & Volunteer Action</h1>
        <p className="text-xs text-slate-400">
          Collaborative citizen initiatives, river cleanups, and pedestrian accessibility audits.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {initiatives.map(item => (
          <Card key={item.id} className="bg-slate-900 border-slate-800 p-5 space-y-4">
            {item.image_url && (
              <div className="h-44 w-full rounded-lg overflow-hidden border border-slate-800">
                <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-400 bg-teal-950 px-2 py-0.5 rounded">
                {item.category}
              </span>
              <span className="text-xs font-bold text-amber-400">
                ★ +{item.points_reward} Karma
              </span>
            </div>
            <h3 className="font-bold text-base text-white">{item.title}</h3>
            <p className="text-xs text-slate-400">{item.description}</p>
            <div className="p-3 rounded bg-slate-950 flex justify-between text-xs text-slate-400">
              <span>Date: {formatDate(item.event_date)}</span>
              <span>Volunteers: {item.registered_volunteers} / {item.target_volunteers}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
