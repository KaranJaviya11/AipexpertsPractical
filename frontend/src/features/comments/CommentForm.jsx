import { useId } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import clsx from 'clsx';
import { Button, Textarea } from '../../components/ui';
import { getErrorMessage, getFieldErrors } from '../../utils/apiError';
import { COMMENT_MAX, commentSchema } from './commentSchema';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const SUBMIT_HINT = `${isMac ? '⌘' : 'Ctrl'}+Enter to send`;

/**
 * Textarea form used to add and to edit a comment. Ctrl/Cmd+Enter submits.
 * `onSubmit(content)` may throw: the server's message is shown under the field,
 * unless `onError` handles it (return true to skip the inline message).
 *
 * @param {{ label: string, initialValue?: string, submitLabel: string, onSubmit: Function,
 *           onCancel?: Function, onError?: (error) => boolean, resetOnSuccess?: boolean,
 *           autoFocus?: boolean, placeholder?: string }} props
 */
export function CommentForm({
  label,
  initialValue = '',
  submitLabel,
  onSubmit,
  onCancel,
  onError,
  resetOnSuccess = false,
  autoFocus = false,
  placeholder,
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(commentSchema), defaultValues: { content: initialValue } });

  const length = useWatch({ control, name: 'content' })?.length ?? 0;

  const submit = handleSubmit(async ({ content }) => {
    try {
      await onSubmit(content);
      if (resetOnSuccess) {
        reset({ content: '' });
      }
    } catch (error) {
      if (onError?.(error)) {
        return;
      }
      setError('content', {
        type: 'server',
        message: getFieldErrors(error).content ?? getErrorMessage(error),
      });
    }
  });

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      if (!isSubmitting) {
        submit();
      }
    } else if (event.key === 'Escape' && onCancel) {
      // Cancel the edit instead of closing the drawer.
      event.stopPropagation();
      onCancel();
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-2">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Textarea
        id={id}
        rows={3}
        placeholder={placeholder}
        autoFocus={autoFocus}
        readOnly={isSubmitting}
        invalid={Boolean(errors.content)}
        aria-describedby={errors.content ? errorId : `${id}-hint`}
        onKeyDown={onKeyDown}
        className="resize-y"
        {...register('content')}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 text-xs">
          {errors.content ? (
            <p id={errorId} role="alert" className="text-red-600">
              {errors.content.message}
            </p>
          ) : (
            <p id={`${id}-hint`} className="hidden text-slate-500 sm:block">
              {SUBMIT_HINT}
              {onCancel && ' · Esc to cancel'}
            </p>
          )}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span
            className={clsx('text-xs', length > COMMENT_MAX ? 'text-red-600' : 'text-slate-400')}
          >
            {length}/{COMMENT_MAX}
          </span>
          {onCancel && (
            <Button variant="secondary" size="sm" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </Button>
          )}
          <Button type="submit" size="sm" loading={isSubmitting}>
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
