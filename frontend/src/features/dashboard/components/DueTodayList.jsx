import { CalendarCheck } from 'lucide-react';
import { Link } from 'react-router';
import {
  Avatar,
  EmptyState,
  PriorityBadge,
  Skeleton,
  SkeletonGroup,
  StatusBadge,
} from '../../../components/ui';
import { paths } from '../../../utils/paths';

export function DueTodaySkeleton() {
  return (
    <SkeletonGroup label="Loading issues due today" className="divide-y divide-slate-100">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="size-6 rounded-full" />
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Open issues due today (up to 10, highest priority first), each linking to the issue. */
export function DueTodayList({ dueToday }) {
  const { total = 0, issues = [] } = dueToday ?? {};

  if (total === 0) {
    return (
      <EmptyState
        icon={CalendarCheck}
        title="Nothing due today"
        description="No open issues have today as their due date."
      />
    );
  }

  return (
    <div>
      <ul className="-mx-2 divide-y divide-slate-100">
        {issues.map((issue) => (
          <li key={issue._id}>
            <Link
              to={paths.issue(issue.project._id, issue._id)}
              className="flex flex-col gap-2 rounded-md px-2 py-3 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600 sm:flex-row sm:items-center sm:gap-3"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span className="shrink-0 font-mono text-xs text-slate-500">{issue.key}</span>
                <span className="truncate text-sm font-medium text-slate-900">{issue.title}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <PriorityBadge priority={issue.priority} />
                <StatusBadge status={issue.status} />
                <span
                  className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600"
                  title={issue.project.name}
                >
                  {issue.project.key}
                </span>
                <Avatar user={issue.assignee} size="xs" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {total > issues.length && (
        <p className="mt-3 text-xs text-slate-500">
          Showing {issues.length} of {total} issues due today.
        </p>
      )}
    </div>
  );
}
