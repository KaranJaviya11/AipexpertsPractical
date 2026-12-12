import { useId, useRef, useState } from 'react';
import clsx from 'clsx';
import { History, MessageSquare } from 'lucide-react';
import { SectionErrorBoundary } from '../../../components/errors/SectionErrorBoundary';
import { CommentsSection } from '../../comments/CommentsSection';
import { IssueActivity } from './IssueActivity';

const TABS = [
  { id: 'comments', label: 'Comments', icon: MessageSquare },
  { id: 'activity', label: 'Activity', icon: History },
];

/**
 * Comments | Activity tabs (WAI-ARIA tabs: arrow keys move between tabs).
 * Both panels stay mounted so a half-written comment survives a tab switch.
 */
export function IssueTabs({ issueId }) {
  const baseId = useId();
  const [active, setActive] = useState('comments');
  const tabRefs = useRef({});

  const onKeyDown = (event) => {
    const index = TABS.findIndex((t) => t.id === active);
    let next = null;
    if (event.key === 'ArrowRight') {
      next = TABS[(index + 1) % TABS.length];
    } else if (event.key === 'ArrowLeft') {
      next = TABS[(index - 1 + TABS.length) % TABS.length];
    } else if (event.key === 'Home') {
      next = TABS[0];
    } else if (event.key === 'End') {
      next = TABS[TABS.length - 1];
    }
    if (next) {
      event.preventDefault();
      setActive(next.id);
      tabRefs.current[next.id]?.focus();
    }
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="Comments and activity"
        className="mb-4 flex gap-1 border-b border-slate-200"
        onKeyDown={onKeyDown}
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const selected = active === id;
          return (
            <button
              key={id}
              ref={(node) => {
                tabRefs.current[id] = node;
              }}
              type="button"
              role="tab"
              id={`${baseId}-${id}-tab`}
              aria-selected={selected}
              aria-controls={`${baseId}-${id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(id)}
              className={clsx(
                '-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
                selected
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800',
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {TABS.map(({ id }) => (
        <div
          key={id}
          role="tabpanel"
          id={`${baseId}-${id}-panel`}
          aria-labelledby={`${baseId}-${id}-tab`}
          hidden={active !== id}
        >
          {id === 'comments' ? (
            <SectionErrorBoundary title="Could not show the comments" resetKeys={[issueId]}>
              <CommentsSection issueId={issueId} />
            </SectionErrorBoundary>
          ) : (
            <SectionErrorBoundary title="Could not show the activity" resetKeys={[issueId]}>
              <IssueActivity issueId={issueId} />
            </SectionErrorBoundary>
          )}
        </div>
      ))}
    </div>
  );
}
