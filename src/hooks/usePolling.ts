'use client';

import { useEffect, useRef } from 'react';

export const usePolling = (callback: () => void, delayMs: number | null = 60000): void => {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delayMs === null) return;

    const id = window.setInterval(() => {
      savedCallback.current();
    }, delayMs);

    return () => window.clearInterval(id);
  }, [delayMs]);
};
