import React from 'react';
import { Card, BellIcon } from '@cityfix/ui';

export default function NotificationsView() {
  const alerts = [
    { title: 'Pipeline Segment Replaced', desc: 'Jal Board completed repair at Connaught Place Inner Circle.', time: '2h ago' },
    { title: '+50 Karma Credited', desc: 'Your reported road surface depression was triaged by PWD.', time: '5h ago' },
    { title: 'Drainage Desilting Notice', desc: 'Stormwater inspection crew active on east corridor.', time: '1d ago' },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-black text-white">Desktop Notifications & Alerts</h1>
      <div className="space-y-3">
        {alerts.map((a, i) => (
          <Card key={i} className="bg-slate-900 border-slate-800 p-4 flex items-start gap-3">
            <div className="p-2 rounded bg-teal-950 text-teal-400">
              <BellIcon size={18} />
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-center">
                <h4 className="font-bold text-sm text-white">{a.title}</h4>
                <span className="text-[11px] text-slate-500">{a.time}</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{a.desc}</p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
