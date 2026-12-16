import { useState } from 'react';
import { useNetworkStatus } from '../hooks/useNetworkStatus';

export default function ConnectionBanner({ onRetry }) {
  const { isOnline, wasOffline } = useNetworkStatus();
  const [dismissedRecovery, setDismissedRecovery] = useState(false);

  if (!isOnline) {
    return (
      <div
        role="alert"
        className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs sm:text-sm"
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
            <span>
              You appear to be offline. Live queue updates will resume automatically
              when your connection returns.
            </span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="self-start sm:self-auto px-3 py-1 rounded-lg bg-amber-900 text-white text-xs font-semibold hover:opacity-90 transition cursor-pointer"
            >
              Retry Now
            </button>
          )}
        </div>
      </div>
    );
  }

  if (wasOffline && !dismissedRecovery) {
    return (
      <div
        role="status"
        className="bg-emerald-50 border-b border-emerald-200 text-emerald-900 px-4 py-2.5 text-xs sm:text-sm"
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <span>Connection restored. Queue status is back online.</span>
          <button
            type="button"
            onClick={() => setDismissedRecovery(true)}
            className="text-xs font-semibold underline hover:opacity-80 cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      </div>
    );
  }

  return null;
}
