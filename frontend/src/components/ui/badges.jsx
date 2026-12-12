import clsx from 'clsx';
import { ArrowDown, ArrowUp, ChevronsUp, Equal } from 'lucide-react';
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
  PROJECT_STATUSES,
  ROLE_OPTIONS,
  findOption,
} from '../../utils/constants';

export function Badge({ className, children }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const option = findOption(ISSUE_STATUSES, status);
  return (
    <Badge className={option.badge}>
      <span className={clsx('size-1.5 rounded-full', option.dot)} aria-hidden="true" />
      {option.label}
    </Badge>
  );
}

const PRIORITY_ICONS = { LOW: ArrowDown, MEDIUM: Equal, HIGH: ArrowUp, CRITICAL: ChevronsUp };

/** Priority as a coloured icon + label (or icon only with `iconOnly`). */
export function PriorityBadge({ priority, iconOnly = false }) {
  const option = findOption(ISSUE_PRIORITIES, priority);
  const Icon = PRIORITY_ICONS[priority] ?? Equal;
  if (iconOnly) {
    return (
      <span title={`${option.label} priority`} className="inline-flex">
        <Icon className={clsx('size-4', option.icon)} aria-label={`${option.label} priority`} />
      </span>
    );
  }
  return (
    <Badge className={option.badge}>
      <Icon className="size-3.5" aria-hidden="true" />
      {option.label}
    </Badge>
  );
}

export function TypeBadge({ type }) {
  const option = findOption(ISSUE_TYPES, type);
  return <Badge className={option.badge}>{option.label}</Badge>;
}

export function ProjectStatusBadge({ status }) {
  const option = findOption(PROJECT_STATUSES, status);
  return <Badge className={option.badge}>{option.label}</Badge>;
}

export function RoleBadge({ role }) {
  const option = findOption(ROLE_OPTIONS, role);
  return <Badge className={option.badge}>{option.label}</Badge>;
}
