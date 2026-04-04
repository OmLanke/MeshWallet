import { useEffect, useRef, useState } from 'react';
import { startBumpDetection, stopBumpDetection } from '../sensors/BumpDetector';

export function useBump(onBump: () => void, enabled: boolean = false) {
  const callbackRef = useRef(onBump);
  callbackRef.current = onBump;

  useEffect(() => {
    if (!enabled) return;
    startBumpDetection(() => callbackRef.current());
    return () => stopBumpDetection();
  }, [enabled]);
}
