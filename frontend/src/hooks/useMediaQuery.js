import { useSyncExternalStore } from 'react';

/** Tailwind's default breakpoints (min-width, px). */
export const BREAKPOINTS = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 };

/** True while the CSS media query matches, e.g. useMediaQuery('(min-width: 1024px)'). */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True from the given Tailwind breakpoint upwards, e.g. useBreakpoint('lg'). */
export function useBreakpoint(name) {
  return useMediaQuery(`(min-width: ${BREAKPOINTS[name]}px)`);
}
