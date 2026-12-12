import clsx from 'clsx';
import { Select } from '../../../components/ui';
import { ROLE_OPTIONS } from '../../../utils/constants';

/**
 * Role dropdown for one user. It always shows the saved role: picking another
 * value only asks for confirmation (onRequestChange), so a cancelled or failed
 * change needs no reset. Disabled on the admin's own row.
 *
 * @param {{ fullWidth?: boolean }} props fullWidth stretches it (phone cards)
 */
export function RoleSelect({ user, isSelf, disabled, onRequestChange, fullWidth = false }) {
  return (
    <span
      title={isSelf ? "You can't change your own role" : undefined}
      className={clsx(fullWidth ? 'block w-full' : 'inline-block')}
    >
      <Select
        aria-label={`Role of ${user.name}`}
        value={user.role}
        options={ROLE_OPTIONS}
        disabled={isSelf || disabled}
        onChange={(event) => {
          if (event.target.value !== user.role) {
            onRequestChange(user, event.target.value);
          }
        }}
        className={fullWidth ? 'w-full' : 'w-36'}
      />
    </span>
  );
}
