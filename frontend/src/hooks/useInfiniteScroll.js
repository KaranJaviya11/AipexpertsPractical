import { useEffect, useRef } from 'react';

/**
 * Calls onLoadMore when the returned sentinel element scrolls into view.
 * Put the sentinel at the end of a scrollable list (e.g. a board column).
 *
 * @param {{ onLoadMore: () => void, enabled: boolean, rootMargin?: string }} options
 * @returns {React.RefObject} ref for the sentinel element
 */
export function useInfiniteScroll({ onLoadMore, enabled, rootMargin = '200px' }) {
  const sentinelRef = useRef(null);
  const callbackRef = useRef(onLoadMore);

  useEffect(() => {
    callbackRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!enabled || !node) {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          callbackRef.current();
        }
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled, rootMargin]);

  return sentinelRef;
}
