import { useEffect } from 'react';
import { useStore } from '../store/useStore';

export function useMouseTracker() {
  const setMousePos = useStore((s) => s.setMousePos);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = e.clientX / window.innerWidth;
      const y = e.clientY / window.innerHeight;
      setMousePos(x, y);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [setMousePos]);
}
