import { useEffect, useState } from 'react';

function readOnlineStatus() {
  if (typeof navigator === 'undefined' || typeof navigator.onLine !== 'boolean') {
    return true;
  }
  return navigator.onLine;
}

export function useNetworkStatus() {
  const [status, setStatus] = useState(() => ({
    isOnline: readOnlineStatus(),
    wasOffline: false,
    lastChangedAt: null,
  }));

  useEffect(() => {
    function handleOnline() {
      setStatus((prev) => ({
        isOnline: true,
        wasOffline: !prev.isOnline ? true : prev.wasOffline,
        lastChangedAt: new Date().toISOString(),
      }));
    }

    function handleOffline() {
      setStatus({
        isOnline: false,
        wasOffline: true,
        lastChangedAt: new Date().toISOString(),
      });
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return status;
}

export default useNetworkStatus;
