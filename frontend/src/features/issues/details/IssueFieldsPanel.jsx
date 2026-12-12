import { useId, useState } from 'react';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import {
  Avatar,
  IconButton,
  Input,
  PriorityBadge,
  Select,
  Spinner,
  StatusBadge,
  TypeBadge,
} from '../../../components/ui';
import { useProject } from '../../../hooks/queries/useProject';
import { usePermissions } from '../../../hooks/usePermissions';
import { ISSUE_PRIORITIES, ISSUE_STATUSES, ISSUE_TYPES } from '../../../utils/constants';
import {
  formatDateTime,
  formatDueDate,
  formatRelative,
  isOverdue,
  toDateInputValue,
  todayInputValue,
} from '../../../utils/format';
import { useIssueFieldSave } from './useIssueFieldSave';

/** Label row of a field, with a small spinner while a change is being saved. */
function FieldLabel({ htmlFor, saving, children }) {
  const Tag = htmlFor ? 'label' : 'p';
  return (
    <div className="mb-1 flex h-5 items-center justify-between gap-2">
      <Tag htmlFor={htmlFor} className="text-xs font-medium tracking-wide text-slate-500 uppercase">
        {children}
      </Tag>
      {saving && <Spinner className="size-3 text-slate-400" label="Saving" />}
    </div>
  );
}

function UserChip({ user, emptyLabel = 'Unassigned' }) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-sm text-slate-800">
      <Avatar user={user} size="xs" />
      <span className="truncate">{user?.name ?? emptyLabel}</span>
    </span>
  );
}

/** Select that saves on change (status, priority, type). Read-only badge otherwise. */
function SelectField({ issue, field, label, options, editable, readOnly }) {
  const id = useId();
  const toPayload = (value) => ({ [field]: value });
  const { pendingValue, saving, save } = useIssueFieldSave(issue, toPayload);

  return (
    <div>
      <FieldLabel htmlFor={editable ? id : undefined} saving={saving}>
        {label}
      </FieldLabel>
      {editable ? (
        <Select
          id={id}
          value={pendingValue ?? issue[field]}
          options={options}
          disabled={saving}
          onChange={(event) => save(event.target.value)}
          className="h-9"
        />
      ) : (
        <div className="flex h-9 items-center">{readOnly}</div>
      )}
    </div>
  );
}

function AssigneeField({ issue, editable }) {
  const id = useId();
  const { data: project, isPending } = useProject(editable ? issue.project : undefined);
  const { pendingValue, saving, save } = useIssueFieldSave(issue, (value) => ({
    assigneeId: value || null,
  }));

  const members = project?.members ?? [];
  const current = issue.assignee;
  const options = [
    ...members.map((m) => ({ value: m._id, label: m.name })),
    // Keep the current assignee selectable even if the member list has not loaded.
    ...(current && !members.some((m) => m._id === current._id)
      ? [{ value: current._id, label: current.name }]
      : []),
  ];

  return (
    <div>
      <FieldLabel htmlFor={editable ? id : undefined} saving={saving}>
        Assignee
      </FieldLabel>
      {editable ? (
        <Select
          id={id}
          value={pendingValue ?? current?._id ?? ''}
          placeholder="Unassigned"
          options={options}
          disabled={saving || isPending}
          aria-busy={isPending || undefined}
          onChange={(event) => save(event.target.value)}
          className="h-9"
        />
      ) : (
        <div className="flex h-9 items-center">
          <UserChip user={current} />
        </div>
      )}
    </div>
  );
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Due date: saved when the input loses focus or on Enter (not on every keystroke, so
 * typing a date part by part does not save in-between dates). An incomplete or past
 * value is reverted with a toast. The X button clears it.
 */
function DueDateField({ issue, editable }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const saved = toDateInputValue(issue.dueDate);
  const [draft, setDraft] = useState(null);
  const { pendingValue, saving, save } = useIssueFieldSave(issue, (value) => ({
    dueDate: value || null,
  }));
  const min = todayInputValue();
  const shown = draft ?? pendingValue ?? saved;
  const overdue = !draft && pendingValue === undefined && isOverdue(issue.dueDate, issue.status);

  const isValid = (value) => DATE_PATTERN.test(value) && value >= min;

  const commit = (value) => {
    setDraft(null);
    if (value !== saved) {
      save(value);
    }
  };

  const onBlur = () => {
    if (draft === null) {
      return;
    }
    if (draft === '' || isValid(draft)) {
      commit(draft);
    } else {
      toast.error('Due date must be today or later');
      setDraft(null);
    }
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onBlur();
    }
  };

  return (
    <div className="col-span-2 lg:col-span-1">
      <FieldLabel htmlFor={editable ? id : undefined} saving={saving}>
        Due date
      </FieldLabel>
      {editable ? (
        <div className="flex items-center gap-1">
          <Input
            id={id}
            type="date"
            min={min}
            value={shown}
            disabled={saving}
            invalid={overdue}
            aria-describedby={overdue ? hintId : undefined}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            onBlur={onBlur}
            className={clsx('h-9 min-w-0 flex-1 px-2', overdue && 'text-red-700')}
          />
          {shown && (
            <IconButton
              icon={X}
              label="Clear due date"
              size="sm"
              disabled={saving}
              onClick={() => commit('')}
            />
          )}
        </div>
      ) : (
        <p
          className={clsx(
            'flex h-9 items-center text-sm',
            overdue ? 'text-red-700' : 'text-slate-800',
          )}
        >
          {issue.dueDate ? formatDueDate(issue.dueDate) : 'No due date'}
        </p>
      )}
      {overdue && (
        <p id={hintId} className="mt-1 text-xs font-medium text-red-600">
          Overdue
        </p>
      )}
    </div>
  );
}

function ReadOnlyField({ label, children }) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex min-h-9 items-center text-sm text-slate-800">{children}</div>
    </div>
  );
}

/** Status, priority, type, assignee, due date, reporter and dates of the issue. */
export function IssueFieldsPanel({ issue }) {
  const can = usePermissions();
  const canEdit = can.editIssue(issue);

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-lg border border-slate-200 bg-slate-50/60 p-4 lg:grid-cols-1">
      <SelectField
        issue={issue}
        field="status"
        label="Status"
        options={ISSUE_STATUSES}
        editable={can.moveIssue(issue)}
        readOnly={<StatusBadge status={issue.status} />}
      />
      <SelectField
        issue={issue}
        field="priority"
        label="Priority"
        options={ISSUE_PRIORITIES}
        editable={canEdit}
        readOnly={<PriorityBadge priority={issue.priority} />}
      />
      <SelectField
        issue={issue}
        field="type"
        label="Type"
        options={ISSUE_TYPES}
        editable={canEdit}
        readOnly={<TypeBadge type={issue.type} />}
      />
      <AssigneeField issue={issue} editable={canEdit && can.changeAssignee} />
      <DueDateField issue={issue} editable={canEdit} />
      <ReadOnlyField label="Reporter">
        <UserChip user={issue.reporter} emptyLabel="Unknown" />
      </ReadOnlyField>
      <ReadOnlyField label="Created">
        <span title={formatDateTime(issue.createdAt)}>{formatRelative(issue.createdAt)}</span>
      </ReadOnlyField>
      <ReadOnlyField label="Updated">
        <span title={formatDateTime(issue.updatedAt)}>{formatRelative(issue.updatedAt)}</span>
      </ReadOnlyField>
    </div>
  );
}
