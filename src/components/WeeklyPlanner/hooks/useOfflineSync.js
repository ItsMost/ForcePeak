import { useEffect, useState } from 'react';
import { workoutSaver } from '../../../lib/workoutSaver.js';

/**
 * Online/offline status + replay of unsynced edits (see lib/daySaver.js).
 * Same localStorage key as always (agilitylap_offline_queue). Only entries that were really saved leave it.
 */
export function useOfflineSync(handleToast) {
  const [isOnline, setIsOnline] = useState(() => typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncStatus, setSyncStatus] = useState('synced');

  const syncOfflineQueue = async () => {
    if (workoutSaver.queueLength() === 0) {
      setSyncStatus('synced');
      return;
    }
    setSyncStatus('syncing');
    const { sent, left } = await workoutSaver.sync();
    setSyncStatus(left ? 'offline' : 'synced');
    if (sent && !left) handleToast('Offline changes synced successfully!');
  };

  useEffect(() => {
    const handleOnline = () => { setIsOnline(true); syncOfflineQueue(); };
    const handleOffline = () => { setIsOnline(false); setSyncStatus('offline'); };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if (navigator.onLine) syncOfflineQueue();
    else setSyncStatus('offline');
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
    // Runs once on mount, exactly like before.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { isOnline, setIsOnline, syncStatus, setSyncStatus, syncOfflineQueue };
}
