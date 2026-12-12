import clsx from 'clsx';
import { useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';
import { useDialogBehavior } from './useDialogBehavior';

const WIDTHS = { md: 'sm:max-w-lg', lg: 'sm:max-w-xl lg:max-w-2xl' };

/**
 * Panel sliding in from the right (or left for navigation).
 * Full width on phones, a side panel from `sm` up.
 */
export function Drawer({
  isOpen,
  onClose,
  title,
  side = 'right',
  size = 'lg',
  headerActions,
  children,
}) {
  const titleId = useId();
  const panelRef = useDialogBehavior(isOpen, onClose);

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={clsx(
          'relative flex h-full w-full flex-col bg-white shadow-xl outline-none',
          side === 'right' ? 'ml-auto' : 'mr-auto',
          WIDTHS[size],
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
          <h2 id={titleId} className="min-w-0 truncate text-base font-semibold text-slate-900">
            {title}
          </h2>
          <div className="flex items-center gap-1">
            {headerActions}
            <IconButton icon={X} label="Close" size="sm" onClick={onClose} data-close />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
