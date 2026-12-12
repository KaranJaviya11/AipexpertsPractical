import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Keeps filters (search, status, page, ...) in the URL query string, so a page
 * refresh or a shared link keeps them.
 *
 * @param {Record<string, string>} defaults values used when a key is missing
 * @returns {{ filters, setFilter, setFilters, resetFilters }}
 *   Changing any filter other than "page" resets page to 1.
 */
export function useUrlFilters(defaults = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultsKey = JSON.stringify(defaults);

  const filters = useMemo(() => {
    const base = JSON.parse(defaultsKey);
    for (const [key, value] of searchParams.entries()) {
      base[key] = value;
    }
    return base;
  }, [searchParams, defaultsKey]);

  const setFilters = useCallback(
    (changes) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(changes)) {
            if (value === undefined || value === null || value === '') {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          }
          if (!('page' in changes)) {
            next.delete('page');
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const setFilter = useCallback((key, value) => setFilters({ [key]: value }), [setFilters]);

  const resetFilters = useCallback(
    () => setSearchParams(new URLSearchParams(), { replace: true }),
    [setSearchParams],
  );

  return { filters, setFilter, setFilters, resetFilters };
}
