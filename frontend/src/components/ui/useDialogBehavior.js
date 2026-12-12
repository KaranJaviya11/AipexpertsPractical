import { useEffect, useRef } from 'react';

/**
 * Shared behaviour for Modal and Drawer while open:
 * Escape closes, page scroll is locked, focus moves into the panel and returns
 * to the previously focused element on close.
 */
export function useDialogBehavior(isOpen, onClose) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const previouslyFocused = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const focusTarget =
      panelRef.current?.querySelector('[data-autofocus]') ??
      panelRef.current?.querySelector('input, textarea, select, button:not([data-close])') ??
      panelRef.current;
    focusTarget?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    };
  }, [isOpen]);

  return panelRef;
}
