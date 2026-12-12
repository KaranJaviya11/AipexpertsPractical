import { Link2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog, IconButton } from '../../../components/ui';
import { useDisclosure } from '../../../hooks/useDisclosure';
import { usePermissions } from '../../../hooks/usePermissions';
import { getErrorMessage } from '../../../utils/apiError';
import { useDeleteIssue } from './useIssueDetails';

const copyLink = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied');
  } catch {
    toast.error('Could not copy the link');
  }
};

/** Drawer header buttons: copy link, delete (ADMIN only). */
export function IssueHeaderActions({ issue, onDeleted }) {
  const can = usePermissions();
  const confirm = useDisclosure();
  const deleteIssue = useDeleteIssue(issue);

  const onConfirmDelete = () => {
    deleteIssue.mutate(undefined, {
      onSuccess: () => {
        toast.success(`${issue.key} deleted`);
        confirm.close();
        onDeleted();
      },
      onError: (error) => toast.error(getErrorMessage(error)),
    });
  };

  return (
    <>
      <IconButton icon={Link2} label="Copy link to this issue" size="sm" onClick={copyLink} />
      {can.deleteIssue && (
        <IconButton
          icon={Trash2}
          label="Delete issue"
          size="sm"
          onClick={confirm.open}
          className="hover:bg-red-50 hover:text-red-600"
        />
      )}
      <ConfirmDialog
        isOpen={confirm.isOpen}
        onClose={confirm.close}
        onConfirm={onConfirmDelete}
        loading={deleteIssue.isPending}
        title={`Delete ${issue.key}?`}
        message="The issue, its comments and its history will be deleted. This cannot be undone."
        confirmLabel="Delete issue"
      />
    </>
  );
}
