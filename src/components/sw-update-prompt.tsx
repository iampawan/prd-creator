'use client';

import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * Detects when a new service worker (i.e. a new deploy) has been installed and
 * offers a one-click reload. Without this, installed PWAs keep serving the old
 * bundle until the worker is replaced, which looks like "my change didn't take".
 */
export function SwUpdatePrompt() {
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let cancelled = false;
    const markReady = () => {
      if (!cancelled) setUpdateReady(true);
    };

    // A new worker took control of this page (skipWaiting + clientsClaim).
    navigator.serviceWorker.addEventListener('controllerchange', markReady);

    navigator.serviceWorker.ready
      .then((reg) => {
        if (reg.waiting) markReady();
        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          installing?.addEventListener('statechange', () => {
            if (
              installing.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              markReady();
            }
          });
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', markReady);
    };
  }, []);

  if (!updateReady) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-[60] flex justify-center px-4">
      <div className="flex items-center gap-4 border-[3px] border-black bg-[#FFEB3B] px-4 py-3 shadow-[6px_6px_0px_#000]">
        <span className="text-sm font-bold tracking-wide text-black uppercase">
          A new version is available.
        </span>
        <button
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 border-[2px] border-black bg-white px-3 py-1.5 text-sm font-bold text-black uppercase shadow-[2px_2px_0px_#000] transition-all hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[3px_3px_0px_#000]"
        >
          <RefreshCw className="h-4 w-4" />
          Reload
        </button>
      </div>
    </div>
  );
}
