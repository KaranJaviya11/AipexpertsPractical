import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Button, FormField, Input, Modal, Select, Textarea } from '../../../components/ui';
import { applyFieldErrors, getErrorMessage, getErrorStatus } from '../../../utils/apiError';
import { PROJECT_STATUSES } from '../../../utils/constants';
import { useCreateProject, useUpdateProject } from '../hooks';
import { createProjectSchema, DESCRIPTION_MAX, editProjectSchema } from '../projectSchemas';

const FORM_ID = 'project-form';

/**
 * Create a project (no `project` prop) or edit one. Rendered only while open, so the
 * form starts fresh every time. The key can be set only when creating.
 */
export function ProjectFormModal({ project, onClose }) {
  const isEdit = Boolean(project);
  const createMutation = useCreateProject();
  const updateMutation = useUpdateProject(project?._id);

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(isEdit ? editProjectSchema : createProjectSchema),
    defaultValues: {
      name: project?.name ?? '',
      key: project?.key ?? '',
      description: project?.description ?? '',
      status: project?.status ?? 'PENDING',
    },
  });

  const descriptionLength = useWatch({ control, name: 'description' })?.length ?? 0;
  const keyField = register('key');

  const onSubmit = async (values) => {
    try {
      if (isEdit) {
        const { name, description, status } = values;
        await updateMutation.mutateAsync({ name, description, status });
        toast.success('Project updated');
      } else {
        const saved = await createMutation.mutateAsync(values);
        toast.success(`Project ${saved.key} created`);
      }
      onClose();
    } catch (error) {
      if (!isEdit && getErrorStatus(error) === 409) {
        setError('key', { type: 'server', message: getErrorMessage(error) }, { shouldFocus: true });
        return;
      }
      const fields = isEdit
        ? ['name', 'description', 'status']
        : ['name', 'key', 'description', 'status'];
      if (getErrorStatus(error) === 400 && applyFieldErrors(error, setError, fields)) {
        return;
      }
      toast.error(getErrorMessage(error));
    }
  };

  const describedBy = (field) => (errors[field] ? `${field}-error` : undefined);

  return (
    <Modal
      isOpen
      onClose={isSubmitting ? () => {} : onClose}
      title={isEdit ? 'Edit project' : 'New project'}
      description={isEdit ? undefined : 'Create a project and start tracking its issues.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID} loading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <FormField label="Name" htmlFor="name" error={errors.name?.message} required>
          <Input
            id="name"
            autoComplete="off"
            maxLength={100}
            invalid={Boolean(errors.name)}
            aria-describedby={describedBy('name')}
            data-autofocus
            {...register('name')}
          />
        </FormField>

        <FormField
          label="Key"
          htmlFor="key"
          error={errors.key?.message}
          required={!isEdit}
          hint={
            isEdit
              ? 'The key cannot be changed.'
              : 'Used in issue keys, e.g. ECOM-101, cannot be changed later'
          }
        >
          {isEdit ? (
            <Input id="key" value={project.key} readOnly disabled className="font-mono" />
          ) : (
            <Input
              id="key"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={10}
              className="font-mono uppercase"
              invalid={Boolean(errors.key)}
              aria-describedby={describedBy('key')}
              {...keyField}
              onChange={(event) => {
                event.target.value = event.target.value.toUpperCase();
                keyField.onChange(event);
              }}
            />
          )}
        </FormField>

        <FormField
          label="Description"
          htmlFor="description"
          error={errors.description?.message}
          hint={`${descriptionLength}/${DESCRIPTION_MAX} characters`}
        >
          <Textarea
            id="description"
            rows={4}
            invalid={Boolean(errors.description)}
            aria-describedby={describedBy('description')}
            {...register('description')}
          />
        </FormField>

        <FormField label="Status" htmlFor="status" error={errors.status?.message} required>
          <Select
            id="status"
            options={PROJECT_STATUSES}
            invalid={Boolean(errors.status)}
            aria-describedby={describedBy('status')}
            {...register('status')}
          />
        </FormField>
      </form>
    </Modal>
  );
}
