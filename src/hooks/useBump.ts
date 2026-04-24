import { useCallback, useEffect, useRef, useState } from 'react';
import { startBumpDetection, stopBumpDetection } from '../sensors/BumpDetector';

export type BumpState = 'idle' | 'listening' | 'bumped';

export function useBump(onBump?: () => void) {
  const [bumpState, setBumpState] = useState<BumpState>('idle');
  const onBumpRef = useRef(onBump);
  onBumpRef.current = onBump;

  const startListening = useCallback(() => {
    setBumpState('listening');
    startBumpDetection(() => {
      setBumpState('bumped');
      onBumpRef.current?.();
    });
  }, []);

  const stopListening = useCallback(() => {
    stopBumpDetection();
    setBumpState('idle');
  }, []);

  useEffect(() => {
    return () => {
      stopBumpDetection();
    };
  }, []);

  return { bumpState, startListening, stopListening };
}
