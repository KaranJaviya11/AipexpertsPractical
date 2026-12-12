import clsx from 'clsx';
import { CalendarDays, Lock } from 'lucide-react';
import { useDraggable } from '@dnd-kit/core';
import { Avatar, PriorityBadge, TypeBadge } from '../../../components/ui';
import { formatDueDate, isOverdue } from '../../../utils/format';

const LOCK_HINT = 'Only the assignee or a manager can move this issue';

/** Card body, shared by the board card and the drag overlay. */
export function IssueCardContent({ issue, locked = false }) {
  const overdue = isOverdue(issue.dueDate, issue.status);

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-slate-500">{issue.key}</span>
        {locked && (
          <span title={LOCK_HINT} className="text-slate-400">
            <Lock className="size-3.5" aria-label={LOCK_HINT} />
          </span>
        )}
      </div>
      <p className="mt-1 line-clamp-2 text-sm font-medium break-words text-slate-900">
        {issue.title}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <TypeBadge type={issue.type} />
        <PriorityBadge priority={issue.priority} iconOnly />
        {issue.dueDate && (
          <span
            className={clsx(
              'inline-flex items-center gap-1 text-xs whitespace-nowrap',
              overdue ? 'font-medium text-red-600' : 'text-slate-500',
            )}
            title={overdue ? 'Overdue' : 'Due date'}
          >
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatDueDate(issue.dueDate)}
            {overdue && <span className="sr-only">(overdue)</span>}
          </span>
        )}
        <Avatar user={issue.assignee} size="xs" className="ml-auto" />
      </div>
    </>
  );
}

const cardClass =
  'relative block w-full rounded-md border border-slate-200 bg-white p-3 text-left shadow-xs outline-none';

/** Board card: click or Enter opens the issue; drag (if allowed) moves it to another column. */
export function IssueCard({ issue, status, canMove, onOpen }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: issue._id,
    data: { issue, status },
    disabled: !canMove,
  });

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !isDragging) {
      event.preventDefault();
      onOpen(issue);
      return;
    }
    listeners?.onKeyDown?.(event);
  };

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      role="button"
      tabIndex={0}
      aria-roledescription={canMove ? 'draggable issue' : 'issue'}
      aria-label={`${issue.key}: ${issue.title}`}
      onKeyDown={handleKeyDown}
      onClick={() => onOpen(issue)}
      className={clsx(
        cardClass,
        'transition-shadow hover:border-slate-300 hover:shadow-sm focus-visible:ring-2 focus-visible:ring-blue-600',
        canMove ? 'cursor-grab' : 'cursor-pointer',
        isDragging && 'opacity-40',
      )}
    >
      <IssueCardContent issue={issue} locked={!canMove} />
    </div>
  );
}

/** What follows the pointer while dragging. */
export function IssueCardOverlay({ issue }) {
  return (
    <div className={clsx(cardClass, 'rotate-2 cursor-grabbing shadow-lg ring-2 ring-blue-500')}>
      <IssueCardContent issue={issue} />
    </div>
  );
}
