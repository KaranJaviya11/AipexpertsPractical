import clsx from 'clsx';
import {
  AlarmClock,
  CircleCheck,
  CircleDot,
  FolderKanban,
  FolderOpen,
  ListTodo,
} from 'lucide-react';
import { Skeleton, SkeletonGroup } from '../../../components/ui';

const CARDS = [
  {
    key: 'totalProjects',
    label: 'Total projects',
    icon: FolderKanban,
    tone: 'text-blue-600 bg-blue-50',
  },
  {
    key: 'activeProjects',
    label: 'Active projects',
    icon: FolderOpen,
    tone: 'text-emerald-600 bg-emerald-50',
  },
  {
    key: 'totalIssues',
    label: 'Total issues',
    icon: ListTodo,
    tone: 'text-violet-600 bg-violet-50',
  },
  { key: 'openIssues', label: 'Open issues', icon: CircleDot, tone: 'text-sky-600 bg-sky-50' },
  {
    key: 'completedIssues',
    label: 'Completed issues',
    icon: CircleCheck,
    tone: 'text-emerald-600 bg-emerald-50',
  },
  {
    key: 'overdueIssues',
    label: 'Overdue issues',
    icon: AlarmClock,
    tone: 'text-red-600 bg-red-50',
    highlight: true,
  },
];

const GRID = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6';

export function StatCardsSkeleton() {
  return (
    <SkeletonGroup label="Loading statistics" className={GRID}>
      {CARDS.map((card) => (
        <div key={card.key} className="rounded-lg border border-slate-200 bg-white p-4">
          <Skeleton className="size-8" />
          <Skeleton className="mt-3 h-7 w-12" />
          <Skeleton className="mt-2 h-3.5 w-24" />
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Six headline numbers. Overdue is highlighted in red when above zero. */
export function StatCards({ stats }) {
  return (
    <ul className={GRID} aria-label="Statistics">
      {CARDS.map(({ key, label, icon: Icon, tone, highlight }) => {
        const value = stats[key] ?? 0;
        const alert = highlight && value > 0;
        return (
          <li
            key={key}
            className={clsx(
              'min-w-0 rounded-lg border bg-white p-4',
              alert ? 'border-red-300 bg-red-50/60 ring-1 ring-red-200' : 'border-slate-200',
            )}
          >
            <span
              className={clsx('inline-flex size-8 items-center justify-center rounded-md', tone)}
            >
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <p
              className={clsx(
                'mt-3 text-2xl font-semibold tabular-nums',
                alert ? 'text-red-700' : 'text-slate-900',
              )}
            >
              {value}
            </p>
            <p
              className={clsx('mt-0.5 truncate text-sm', alert ? 'text-red-700' : 'text-slate-500')}
            >
              {label}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
