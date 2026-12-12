import { useEffect, useRef, useState } from 'react';
import { useDebounce } from '../../hooks/useDebounce';

/**
 * Text input state for a URL "search" filter. The URL is updated only after typing
 * stops, and only when the value really changed (so the page number in the URL is
 * kept on first load).
 *
 * @param {string} urlValue current value in the URL
 * @param {(value: string) => void} applyToUrl writes the new value to the URL
 * @returns {[string, (value: string) => void]} input value and setter
 */
export function useDebouncedSearchFilter(urlValue, applyToUrl) {
  const [input, setInput] = useState(urlValue);
  const debounced = useDebounce(input);
  const urlValueRef = useRef(urlValue);
  const applyRef = useRef(applyToUrl);

  useEffect(() => {
    urlValueRef.current = urlValue;
    applyRef.current = applyToUrl;
  });

  useEffect(() => {
    const next = debounced.trim();
    if (next !== urlValueRef.current) {
      applyRef.current(next);
    }
  }, [debounced]);

  return [input, setInput];
}
