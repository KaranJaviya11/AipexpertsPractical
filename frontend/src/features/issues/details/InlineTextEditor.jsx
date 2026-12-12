import { useId } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Input, Textarea } from '../../../components/ui';
import { getErrorMessage, getFieldErrors } from '../../../utils/apiError';

/**
 * Edit form for one text field (title or description).
 * Enter (title) or Ctrl/Cmd+Enter (description) saves, Escape cancels.
 *
 * @param {{ label: string, field: string, initialValue: string, schema: import('zod').ZodType,
 *           maxLength: number, multiline?: boolean, onSave: (value: string) => Promise<void>,
 *           onCancel: () => void }} props
 */
export function InlineTextEditor({
  label,
  field,
  initialValue,
  schema,
  maxLength,
  multiline = false,
  onSave,
  onCancel,
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { value: initialValue } });

  const length = useWatch({ control, name: 'value' })?.length ?? 0;

  const submit = handleSubmit(async ({ value }) => {
    try {
      await onSave(value);
    } catch (error) {
      // Backend validation errors are keyed by the API field name.
      setError('value', {
        type: 'server',
        message: getFieldErrors(error)[field] ?? getErrorMessage(error),
      });
    }
  });

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      // Keep Escape from also closing the drawer.
      event.stopPropagation();
      onCancel();
    } else if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    }
  };

  const Control = multiline ? Textarea : Input;

  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Control
        id={id}
        rows={multiline ? 8 : undefined}
        autoFocus
        invalid={Boolean(errors.value)}
        aria-describedby={errors.value ? errorId : undefined}
        onKeyDown={onKeyDown}
        className={multiline ? undefined : 'text-base font-semibold'}
        {...register('value')}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 text-xs">
          {errors.value ? (
            <p id={errorId} role="alert" className="text-red-600">
              {errors.value.message}
            </p>
          ) : (
            <p className="text-slate-500">
              {multiline ? 'Ctrl+Enter to save · Esc to cancel' : 'Enter to save · Esc to cancel'}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span
            className={length > maxLength ? 'text-xs text-red-600' : 'text-xs text-slate-400'}
            aria-live="polite"
          >
            {length}/{maxLength}
          </span>
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={isSubmitting}>
            Save
          </Button>
        </div>
      </div>
    </form>
  );
}
