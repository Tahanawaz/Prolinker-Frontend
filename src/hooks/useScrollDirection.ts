import { useEffect, useState } from 'react';

export type ScrollDirection = 'up' | 'down';

/**
 * Which way the page is scrolling. Reports "down" only after the visitor has scrolled past
 * `minY` px and moved at least `delta` px, so small jitters and the top of the page never
 * count (rAF-throttled, passive listener).
 */
export function useScrollDirection(delta = 10, minY = 160): ScrollDirection {
  const [direction, setDirection] = useState<ScrollDirection>('up');

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      const y = Math.max(window.scrollY, 0);
      if (Math.abs(y - last) < delta) return;
      setDirection(y > last && y > minY ? 'down' : 'up');
      last = y;
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [delta, minY]);

  return direction;
}
