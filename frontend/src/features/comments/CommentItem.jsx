import { useEffect, useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Avatar, Button, ConfirmDialog } from '../../components/ui';
import { useDisclosure } from '../../hooks/useDisclosure';
import { useAuth } from '../../hooks/useAuth';
import { usePermissions } from '../../hooks/usePermissions';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import { COMMENT_EDIT_WINDOW_MS } from '../../utils/constants';
import { formatDateTime, formatRelative } from '../../utils/format';
import { permissions } from '../../utils/permissions';
import { CommentForm } from './CommentForm';
import { useDeleteComment, useEditComment } from './useComments';

const WINDOW_MINUTES = COMMENT_EDIT_WINDOW_MS / 60000;

/** Whole minutes left to edit (1..20); `now` may lag behind by one tick. */
const minutesLeft = (comment, now) => {
  const msLeft = new Date(comment.createdAt).getTime() + COMMENT_EDIT_WINDOW_MS - now;
  return Math.min(WINDOW_MINUTES, Math.max(1, Math.ceil(msLeft / 60000)));
};

/**
 * One comment. The author may edit it during the edit window (the Edit button
 * disappears when it passes; `now` is refreshed by the parent). The author or an
 * ADMIN may delete it.
 */
export function CommentItem({ comment, issueId, now }) {
  const { user } = useAuth();
  const can = usePermissions();
  const [editing, setEditing] = useState(false);
  const editButtonRef = useRef(null);
  const wasEditing = useRef(false);

  // When the edit form closes, return focus to the Edit button (if still allowed).
  useEffect(() => {
    if (wasEditing.current && !editing) {
      editButtonRef.current?.focus();
    }
    wasEditing.current = editing;
  }, [editing]);
  const confirm = useDisclosure();
  const editComment = useEditComment(issueId);
  const deleteComment = useDeleteComment(issueId);

  // Same rule as usePermissions().editComment, but checked against the ticking `now`.
  const canEdit = permissions.canEditComment(user, comment, now);
  const canDelete = can.deleteComment(comment);

  const onSave = async (content) => {
    if (content === comment.content) {
      setEditing(false);
      return;
    }
    await editComment.mutateAsync({ commentId: comment._id, content });
    toast.success('Comment updated');
    setEditing(false);
  };

  // 403 = edit window passed (or not the author), 404 = comment deleted meanwhile.
  const onEditError = (error) => {
    const status = getErrorStatus(error);
    if (status === 403 || status === 404) {
      toast.error(getErrorMessage(error));
      setEditing(false);
      return true;
    }
    return false;
  };

  const onConfirmDelete = () => {
    deleteComment.mutate(comment._id, {
      onSuccess: () => {
        toast.success('Comment deleted');
        confirm.close();
      },
      onError: (error) => toast.error(getErrorMessage(error)),
    });
  };

  return (
    <li className="flex gap-3">
      <Avatar user={comment.author} size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-sm font-medium text-slate-900">
            {comment.author?.name ?? 'Deleted user'}
          </span>
          <time
            dateTime={comment.createdAt}
            title={formatDateTime(comment.createdAt)}
            className="text-xs text-slate-500"
          >
            {formatRelative(comment.createdAt)}
          </time>
          {comment.editedAt && (
            <span
              className="text-xs text-slate-400"
              title={`Edited ${formatDateTime(comment.editedAt)}`}
            >
              (edited)
            </span>
          )}
        </div>

        {editing ? (
          <div className="mt-2">
            <CommentForm
              label="Edit comment"
              initialValue={comment.content}
              submitLabel="Save"
              autoFocus
              onSubmit={onSave}
              onCancel={() => setEditing(false)}
              onError={onEditError}
            />
          </div>
        ) : (
          <p className="mt-1 text-sm leading-6 break-words whitespace-pre-wrap text-slate-700">
            {comment.content}
          </p>
        )}

        {!editing && (canEdit || canDelete) && (
          <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-1">
            {canEdit && (
              <Button
                ref={editButtonRef}
                variant="ghost"
                size="sm"
                icon={Pencil}
                className="h-7 px-2"
                onClick={() => setEditing(true)}
              >
                Edit
              </Button>
            )}
            {canDelete && (
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                className="h-7 px-2 hover:bg-red-50 hover:text-red-700"
                onClick={confirm.open}
              >
                Delete
              </Button>
            )}
            {canEdit && (
              <span className="text-xs text-slate-400">
                Editable for {minutesLeft(comment, now)} more min
              </span>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={confirm.isOpen}
        onClose={confirm.close}
        onConfirm={onConfirmDelete}
        loading={deleteComment.isPending}
        title="Delete comment?"
        message="This comment will be removed for everyone. This cannot be undone."
        confirmLabel="Delete comment"
      />
    </li>
  );
}
