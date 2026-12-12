import clsx from 'clsx';
import { ArrowDown, ArrowUp, ArrowUpDown, CalendarDays } from 'lucide-react';
import { Link } from 'react-router';
import {
  Avatar,
  PriorityBadge,
  Skeleton,
  SkeletonGroup,
  StatusBadge,
  TypeBadge,
} from '../../../components/ui';
import { formatDueDate, formatRelative, isOverdue } from '../../../utils/format';
import { SORTABLE_COLUMNS } from './sortOptions';

function DueDate({ issue }) {
  if (!issue.dueDate) {
    return <span className="text-slate-400">—</span>;
  }
  const overdue = isOverdue(issue.dueDate, issue.status);
  return (
    <span
      className={clsx('whitespace-nowrap', overdue ? 'font-medium text-red-600' : 'text-slate-600')}
    >
      {formatDueDate(issue.dueDate)}
      {overdue && <span className="sr-only"> (overdue)</span>}
    </span>
  );
}

function AssigneeCell({ user }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar user={user} size="xs" />
      <span
        className={clsx('hidden truncate xl:inline', user ? 'text-slate-700' : 'text-slate-400')}
      >
        {user?.name ?? 'Unassigned'}
      </span>
    </span>
  );
}

function SortHeader({ field, label, sort, onSort, className }) {
  const active = sort.sortBy === field;
  const Icon = active ? (sort.order === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown;
  const nextOrder = active ? (sort.order === 'asc' ? 'desc' : 'asc') : SORTABLE_COLUMNS[field];
  return (
    <th
      scope="col"
      className={clsx('px-3 py-2.5', className)}
      aria-sort={active ? (sort.order === 'asc' ? 'ascending' : 'descending') : undefined}
    >
      <button
        type="button"
        onClick={() => onSort(field, nextOrder)}
        className="inline-flex items-center gap-1 rounded font-semibold uppercase hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        {label}
        <Icon className={clsx('size-3.5', !active && 'text-slate-400')} aria-hidden="true" />
      </button>
    </th>
  );
}

const plainHeader = (label, className) => (
  <th scope="col" className={clsx('px-3 py-2.5 font-semibold', className)}>
    {label}
  </th>
);

// Lower-priority columns appear only from xl, so the table fits tablets and laptops
// without sideways scrolling (type is in the issue panel; "Updated" is also a sort option).
const WIDE_ONLY = 'hidden xl:table-cell';

/** md+ : table. Row click (or the title link) opens the issue. */
export function IssueTable({ issues, issueLink, onOpen, sort, onSort }) {
  return (
    <div className="relative hidden overflow-x-auto rounded-lg border border-slate-200 bg-white md:block">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 uppercase">
          <tr>
            {plainHeader('Key', 'w-28')}
            {plainHeader('Title')}
            {plainHeader('Type', WIDE_ONLY)}
            {plainHeader('Status')}
            <SortHeader field="priority" label="Priority" sort={sort} onSort={onSort} />
            {plainHeader('Assignee')}
            <SortHeader field="dueDate" label="Due date" sort={sort} onSort={onSort} />
            <SortHeader
              field="updatedAt"
              label="Updated"
              sort={sort}
              onSort={onSort}
              className={WIDE_ONLY}
            />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {issues.map((issue) => (
            <tr
              key={issue._id}
              onClick={(event) => {
                if (!event.target.closest('a')) {
                  onOpen(issue);
                }
              }}
              className="cursor-pointer hover:bg-slate-50"
            >
              <td className="px-3 py-3 font-mono text-xs whitespace-nowrap text-slate-500">
                {issue.key}
              </td>
              <td className="max-w-md min-w-48 px-3 py-3">
                <Link
                  to={issueLink(issue)}
                  className="line-clamp-2 font-medium text-slate-900 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  {issue.title}
                </Link>
              </td>
              <td className={clsx('px-3 py-3', WIDE_ONLY)}>
                <TypeBadge type={issue.type} />
              </td>
              <td className="px-3 py-3">
                <StatusBadge status={issue.status} />
              </td>
              <td className="px-3 py-3">
                <PriorityBadge priority={issue.priority} />
              </td>
              <td className="px-3 py-3 xl:max-w-44">
                <AssigneeCell user={issue.assignee} />
              </td>
              <td className="px-3 py-3">
                <DueDate issue={issue} />
              </td>
              <td className={clsx('px-3 py-3 whitespace-nowrap text-slate-500', WIDE_ONLY)}>
                {formatRelative(issue.updatedAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Phones: compact cards. */
export function IssueCardList({ issues, issueLink }) {
  return (
    <ul className="space-y-2 md:hidden">
      {issues.map((issue) => (
        <li key={issue._id}>
          <Link
            to={issueLink(issue)}
            className="block rounded-lg border border-slate-200 bg-white p-3 hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-slate-500">{issue.key}</span>
              <StatusBadge status={issue.status} />
            </div>
            <p className="mt-1 line-clamp-2 text-sm font-medium text-slate-900">{issue.title}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <TypeBadge type={issue.type} />
              <PriorityBadge priority={issue.priority} iconOnly />
              {issue.dueDate && (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3.5 text-slate-400" aria-hidden="true" />
                  <DueDate issue={issue} />
                </span>
              )}
              <Avatar user={issue.assignee} size="xs" className="ml-auto" />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function IssueResultsSkeleton({ rows = 8 }) {
  return (
    <SkeletonGroup label="Loading issues">
      <div className="hidden overflow-hidden rounded-lg border border-slate-200 bg-white md:block">
        <Skeleton className="h-10 rounded-none bg-slate-100" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-t border-slate-100 px-3 py-3.5">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="hidden h-4 w-24 lg:block" />
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
      <div className="space-y-2 md:hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    </SkeletonGroup>
  );
}
