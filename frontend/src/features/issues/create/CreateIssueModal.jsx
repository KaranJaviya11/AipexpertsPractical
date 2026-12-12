import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button, FormField, Input, Modal, Select, Textarea } from '../../../components/ui';
import { useAuth } from '../../../hooks/useAuth';
import { usePermissions } from '../../../hooks/usePermissions';
import { useProject } from '../../../hooks/queries/useProject';
import { applyFieldErrors, getErrorMessage, getErrorStatus } from '../../../utils/apiError';
import { ISSUE_PRIORITIES, ISSUE_STATUSES, ISSUE_TYPES } from '../../../utils/constants';
import { todayInputValue } from '../../../utils/format';
import { createIssueDefaults, createIssueSchema, toCreatePayload } from './issueSchema';
import { useCreateIssue } from './useCreateIssue';

const FIELDS = ['title', 'type', 'description', 'priority', 'status', 'assigneeId', 'dueDate'];

/** MEMBER may only leave an issue unassigned or assign it to themselves. */
const assigneeOptions = (members, user, assignToOthers) => {
  const allowed = assignToOthers
    ? members
    : members.filter((member) => String(member._id) === String(user?._id));
  return allowed.map((member) => ({
    value: member._id,
    label: String(member._id) === String(user?._id) ? `${member.name} (me)` : member.name,
  }));
};

function CreateIssueForm({ formId, projectId, defaultStatus, onCreated, onSubmittingChange }) {
  const { user } = useAuth();
  const can = usePermissions();
  const { data: project } = useProject(projectId);
  const createIssue = useCreateIssue(projectId);
  const [formError, setFormError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createIssueSchema),
    defaultValues: createIssueDefaults(defaultStatus),
  });

  const onSubmit = async (values) => {
    setFormError('');
    onSubmittingChange(true);
    try {
      const issue = await createIssue.mutateAsync(toCreatePayload(values));
      toast.success(`${issue.key} created`);
      onCreated(issue);
    } catch (error) {
      const status = getErrorStatus(error);
      if (status === 403) {
        toast.error(getErrorMessage(error));
      } else if (status !== 400 || !applyFieldErrors(error, setError, FIELDS)) {
        setFormError(getErrorMessage(error));
      }
    } finally {
      onSubmittingChange(false);
    }
  };

  const field = (name) => ({
    id: `${formId}-${name}`,
    invalid: Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${formId}-${name}-error` : undefined,
    ...register(name),
  });

  const fieldProps = (name, label, extra) => ({
    label,
    htmlFor: `${formId}-${name}`,
    error: errors[name]?.message,
    ...extra,
  });

  const members = project?.members ?? [];

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {formError}
        </p>
      )}

      <FormField {...fieldProps('title', 'Title', { required: true })}>
        <Input autoFocus maxLength={200} placeholder="Short summary" {...field('title')} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField {...fieldProps('type', 'Type', { required: true })}>
          <Select options={ISSUE_TYPES} placeholder="Choose a type" {...field('type')} />
        </FormField>
        <FormField {...fieldProps('priority', 'Priority')}>
          <Select options={ISSUE_PRIORITIES} {...field('priority')} />
        </FormField>
        <FormField {...fieldProps('status', 'Status')}>
          <Select options={ISSUE_STATUSES} {...field('status')} />
        </FormField>
        <FormField
          {...fieldProps('assigneeId', 'Assignee', {
            hint: can.assignToOthers ? undefined : 'Members can only assign issues to themselves.',
          })}
        >
          <Select
            options={assigneeOptions(members, user, can.assignToOthers)}
            placeholder="Unassigned"
            {...field('assigneeId')}
          />
        </FormField>
        <FormField {...fieldProps('dueDate', 'Due date', { hint: 'Optional' })}>
          <Input type="date" min={todayInputValue()} {...field('dueDate')} />
        </FormField>
      </div>

      <FormField {...fieldProps('description', 'Description', { hint: 'Up to 5000 characters' })}>
        <Textarea rows={5} maxLength={5000} {...field('description')} />
      </FormField>
    </form>
  );
}

/**
 * "Create issue" dialog, used by the board and the list.
 * @param {{ isOpen: boolean, onClose: () => void, projectId: string, defaultStatus?: string }} props
 */
export function CreateIssueModal({ isOpen, onClose, projectId, defaultStatus = 'TODO' }) {
  const formId = useId();
  const [submitting, setSubmitting] = useState(false);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create issue"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={submitting}>
            Create issue
          </Button>
        </>
      }
    >
      <CreateIssueForm
        formId={formId}
        projectId={projectId}
        defaultStatus={defaultStatus}
        onCreated={onClose}
        onSubmittingChange={setSubmitting}
      />
    </Modal>
  );
}
