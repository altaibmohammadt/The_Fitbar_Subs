'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CustomerWithSubscription } from '@/types';
import { buildSubscriptionNotifications } from '@/lib/subscriptions';

interface NotificationsBellProps {
  customers: CustomerWithSubscription[];
}

export const NotificationsBell: React.FC<NotificationsBellProps> = ({ customers }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const items = useMemo(() => buildSubscriptionNotifications(customers), [customers]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="relative p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
        aria-label="Notifications"
        title="Notifications"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.4-1.4A1.97 1.97 0 0118 14.17V11a6 6 0 10-12 0v3.17c0 .53-.2 1.03-.59 1.42L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {items.length > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-xs font-bold bg-red-600 text-white min-w-[1.25rem]">
            {items.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
            <button
              onClick={() => setOpen(false)}
              className="text-gray-400 hover:text-gray-600 text-lg leading-none"
              aria-label="Close notifications"
            >
              ×
            </button>
          </div>

          {items.length === 0 ? (
            <div className="px-4 py-6 text-sm text-gray-500 text-center">No notifications</div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((item) => (
                <li key={item.id} className="px-4 py-3">
                  <p
                    className={`text-sm font-medium ${
                      item.tone === 'red'
                        ? 'text-red-700'
                        : item.tone === 'yellow'
                          ? 'text-yellow-700'
                          : 'text-gray-800'
                    }`}
                  >
                    {item.title}
                  </p>
                  {item.detail && <p className="text-xs text-gray-500 mt-0.5">{item.detail}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
