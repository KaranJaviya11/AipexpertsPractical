import { useState } from 'react';
import { UserMinus, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  IconButton,
  RoleBadge,
} from '../../../components/ui';
import { useAuth } from '../../../hooks/useAuth';
import { getErrorMessage } from '../../../utils/apiError';
import { useRemoveMember } from '../hooks';
import { AddMemberModal } from './AddMemberModal';
import { Panel } from './Panel';

/** Members with role badges. ADMIN can add members and remove them (with confirmation). */
export function MembersPanel({ project, canManage }) {
  const { user } = useAuth();
  const [isAdding, setIsAdding] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const removeMember = useRemoveMember(project._id);
  const members = project.members ?? [];

  const confirmRemove = async () => {
    try {
      await removeMember.mutateAsync(memberToRemove._id);
      toast.success(`${memberToRemove.name} was removed from ${project.key}`);
      setMemberToRemove(null);
    } catch (error) {
      // 409 explains that the member still has issues assigned in this project.
      toast.error(getErrorMessage(error));
      setMemberToRemove(null);
    }
  };

  return (
    <Panel
      title={
        <span className="inline-flex items-center gap-2">
          Members
          <Badge className="bg-slate-100 text-slate-700">{members.length}</Badge>
        </span>
      }
      action={
        canManage && (
          <Button size="sm" icon={UserPlus} onClick={() => setIsAdding(true)}>
            Add member
          </Button>
        )
      }
    >
      {members.length === 0 ? (
        <EmptyState icon={Users} title="No members yet" />
      ) : (
        <ul className="-mx-1 divide-y divide-slate-100">
          {members.map((member) => (
            <li key={member._id} className="flex items-center gap-3 px-1 py-3">
              <Avatar user={member} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900" title={member.name}>
                  {member.name}
                  {member._id === user?._id && (
                    <span className="font-normal text-slate-500"> (you)</span>
                  )}
                </p>
                <p className="truncate text-xs text-slate-500" title={member.email}>
                  {member.email}
                </p>
                <div className="mt-1">
                  <RoleBadge role={member.role} />
                </div>
              </div>
              {canManage && (
                <IconButton
                  icon={UserMinus}
                  size="sm"
                  label={`Remove ${member.name}`}
                  className="hover:bg-red-50 hover:text-red-600"
                  onClick={() => setMemberToRemove(member)}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {isAdding && <AddMemberModal project={project} onClose={() => setIsAdding(false)} />}

      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        onClose={() => !removeMember.isPending && setMemberToRemove(null)}
        onConfirm={confirmRemove}
        loading={removeMember.isPending}
        title="Remove member?"
        confirmLabel="Remove"
        message={
          memberToRemove &&
          `${memberToRemove.name} will lose access to ${project.name}. Members who still have issues assigned in this project cannot be removed.`
        }
      />
    </Panel>
  );
}
