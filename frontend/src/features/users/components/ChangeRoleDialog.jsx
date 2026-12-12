import { LogOut } from 'lucide-react';
import { Button, Modal, RoleBadge } from '../../../components/ui';
import { ROLE_OPTIONS, findOption } from '../../../utils/constants';

/** Confirms a role change and warns that the user will be logged out everywhere. */
export function ChangeRoleDialog({ change, onClose, onConfirm, loading }) {
  if (!change) {
    return null;
  }
  const { user, role } = change;
  const from = findOption(ROLE_OPTIONS, user.role).label;
  const to = findOption(ROLE_OPTIONS, role).label;

  return (
    <Modal
      isOpen
      onClose={() => !loading && onClose()}
      title="Change role?"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={onConfirm} loading={loading} data-autofocus>
            Change role
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-700">
        Change <span className="font-medium text-slate-900">{user.name}</span> from {from} to {to}?
      </p>
      <div className="mt-3 flex items-center gap-2">
        <RoleBadge role={user.role} />
        <span aria-hidden="true" className="text-slate-400">
          →
        </span>
        <RoleBadge role={role} />
      </div>
      <p className="mt-4 flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
        <LogOut className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {user.name} will be logged out of all devices and must sign in again.
      </p>
    </Modal>
  );
}
