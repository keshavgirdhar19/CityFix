'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card, Button, BellIcon, CheckCircleIcon, SparklesIcon } from '@cityfix/ui';

export default function NotificationsPage() {
  const [items, setItems] = useState([
    {
      id: 'notif-1',
      title: 'Pothole Fixed at Moolchand Underpass',
      message: 'Road Maintenance crew completed bitumen resurfacing for issue CFX-DEL-2024-0101.',
      time: '2 hours ago',
      read: false,
      link: '/track?id=CFX-DEL-2024-0101',
    },
    {
      id: 'notif-2',
      title: '+50 Civic Points Added',
      message: 'Your report regarding commercial waste dump was verified by the municipal sanitation officer.',
      time: '6 hours ago',
      read: false,
      link: '/dashboard',
    },
    {
      id: 'notif-3',
      title: 'Community Cleanup Drive this Saturday',
      message: 'Delhi Green Coalition is hosting the Yamuna Ghat clean drive. Register now to earn +150 karma points.',
      time: '1 day ago',
      read: true,
      link: '/initiatives',
    },
  ]);

  const markAllRead = () => {
    setItems(items.map(i => ({ ...i, read: true })));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Civic Notifications & Alerts
          </h1>
          <p className="text-xs text-slate-500">
            Real-time status updates, municipal dispatch alerts, and community drive announcements.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={markAllRead} className="text-xs">
          Mark All Read
        </Button>
      </div>

      <div className="space-y-3">
        {items.map(item => (
          <Card
            key={item.id}
            className={`p-4 flex items-start gap-4 transition-all ${
              !item.read
                ? 'border-l-4 border-l-teal-600 bg-teal-50/20 dark:bg-teal-950/20'
                : 'opacity-80'
            }`}
          >
            <div className="p-2 rounded-lg bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300">
              <BellIcon size={18} />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                  {item.title}
                </h4>
                <span className="text-[11px] text-slate-400">{item.time}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.message}
              </p>
              {item.link && (
                <div className="pt-1">
                  <Link href={item.link} className="text-xs font-bold text-teal-600 hover:underline">
                    View Details →
                  </Link>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
