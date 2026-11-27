import { useCallback, useEffect, useState } from 'react';

export type AppMode = 'rider' | 'driver';

const KEY = 'tuktuki-mode';

// The mode is a screen preference; server actions still verify driver access.
export function useAppMode(isDriver: boolean | undefined) {
  const [mode, setModeState] = useState<AppMode>('rider');

  useEffect(() => {
    if (isDriver === undefined) return;
    const savedMode = localStorage.getItem(KEY);
    setModeState(isDriver && savedMode !== 'rider' ? 'driver' : 'rider');
  }, [isDriver]);

  const setMode = useCallback((nextMode: AppMode) => {
    localStorage.setItem(KEY, nextMode);
    setModeState(nextMode);
    window.dispatchEvent(new Event('tuktuki-mode'));
  }, []);

  useEffect(() => {
    const handleModeChange = () => {
      const savedMode = localStorage.getItem(KEY);
      if (isDriver) setModeState(savedMode === 'rider' ? 'rider' : 'driver');
    };
    window.addEventListener('tuktuki-mode', handleModeChange);
    return () => window.removeEventListener('tuktuki-mode', handleModeChange);
  }, [isDriver]);

  return { mode: isDriver ? mode : 'rider' as AppMode, setMode };
}