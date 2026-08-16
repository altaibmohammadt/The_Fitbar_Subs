'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CustomerWithSubscription } from '@/types';
import { buildSubscriptionNotifications, NotificationLocale } from '@/lib/subscriptions';
import { useLocale } from '@/hooks/useLocale';

interface NotificationsBellProps {
  customers: CustomerWithSubscription[];
}

const DISMISSED_KEY = 'fitbar_dismissed_notifications';

const readDismissed = (): Set<string> => {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(DISMISSED_KEY);
    return raw ? new Set<string>(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
};

const writeDismissed = (ids: Set<string>) => {
  try {
    window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
};

export const NotificationsBell: React.FC<NotificationsBellProps> = ({ customers }) => {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<Set<string>>(() => readDismissed());
  const containerRef = useRef<HTMLDivElement>(null);
  const { locale } = useLocale();

  const items = useMemo(
    () => buildSubscriptionNotifications(customers, locale as NotificationLocale),
    [customers, locale]
  );

  const visibleItems = useMemo(
    () => items.filter((item) => !dismissed.has(item.id)),
    [items, dismissed]
  );

  const handleDismiss = useCallback((id: string) => {
    setDismissed((prev) => {
      const next = new Set(prev);
      next.add(id);
      writeDismissed(next);
      return next;
    });
  }, []);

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
        {visibleItems.length > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-xs font-bold bg-red-600 text-white min-w-[1.25rem]">
            {visibleItems.length}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-16 z-50 max-h-96 overflow-y-auto bg-white rounded-lg shadow-lg border border-gray-200 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900">
              {locale === 'ar' ? 'الإشعارات' : 'Notifications'}
            </h3>
            <button
              onClick={() => setOpen(false)}
              className="text-gray-400 hover:text-gray-600 text-lg leading-none"
              aria-label="Close notifications"
            >
              ×
            </button>
          </div>

          {visibleItems.length === 0 ? (
            <div className="px-4 py-6 text-sm text-gray-500 text-center">
              {locale === 'ar' ? 'لا توجد إشعارات' : 'No notifications'}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {visibleItems.map((item) => (
                <li key={item.id} className="px-4 py-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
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
                  </div>
                  <button
                    onClick={() => handleDismiss(item.id)}
                    className="shrink-0 text-gray-400 hover:text-gray-600 text-sm leading-none p-1"
                    aria-label="Dismiss notification"
                    title={locale === 'ar' ? 'إخفاء' : 'Dismiss'}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
