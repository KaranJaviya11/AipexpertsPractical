import { useEffect, useRef } from 'react';

// Open dialogs, oldest first. Only the last (top-most) one reacts to Escape, so a
// ConfirmDialog opened over a Drawer closes alone.
const openStack = [];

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

    const entry = {};
    openStack.push(entry);

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && openStack.at(-1) === entry) {
        event.stopPropagation();
        onCloseRef.current?.();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      openStack.splice(openStack.indexOf(entry), 1);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    };
  }, [isOpen]);

  return panelRef;
}
