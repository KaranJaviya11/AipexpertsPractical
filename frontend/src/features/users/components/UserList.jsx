import { Avatar, RoleBadge, Skeleton, SkeletonGroup } from '../../../components/ui';
import { formatDate } from '../../../utils/format';
import { RoleSelect } from './RoleSelect';

function UserName({ user, isSelf }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar user={user} />
      <p className="truncate font-medium text-slate-900" title={user.name}>
        {user.name}
        {isSelf && <span className="font-normal text-slate-500"> (you)</span>}
      </p>
    </div>
  );
}

/**
 * Users as cards on phones and a table from md.
 * @param {{ users, currentUserId, pendingUserId, onRequestChange }} props
 */
export function UserList({ users, currentUserId, pendingUserId, onRequestChange }) {
  const selectProps = (user) => ({
    user,
    isSelf: user._id === currentUserId,
    disabled: Boolean(pendingUserId),
    onRequestChange,
  });

  return (
    <>
      <ul className="space-y-3 md:hidden">
        {users.map((user) => (
          <li key={user._id} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <UserName user={user} isSelf={user._id === currentUserId} />
              <RoleBadge role={user.role} />
            </div>
            <p className="mt-2 truncate text-sm text-slate-600" title={user.email}>
              {user.email}
            </p>
            <p className="mt-1 text-xs text-slate-500">Joined {formatDate(user.createdAt)}</p>
            <div className="mt-3">
              <RoleSelect {...selectProps(user)} fullWidth />
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white md:block">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-medium tracking-wide text-slate-500 uppercase">
            <tr>
              <th scope="col" className="px-4 py-3">
                User
              </th>
              <th scope="col" className="px-4 py-3">
                Email
              </th>
              <th scope="col" className="hidden px-4 py-3 lg:table-cell">
                Joined
              </th>
              <th scope="col" className="w-44 px-4 py-3">
                Role
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user._id}>
                <td className="max-w-64 px-4 py-3">
                  <UserName user={user} isSelf={user._id === currentUserId} />
                </td>
                <td className="max-w-72 truncate px-4 py-3 text-slate-600" title={user.email}>
                  {user.email}
                </td>
                <td className="hidden px-4 py-3 whitespace-nowrap text-slate-500 lg:table-cell">
                  {formatDate(user.createdAt)}
                </td>
                <td className="px-4 py-3">
                  <RoleSelect {...selectProps(user)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function UserListSkeleton() {
  return (
    <SkeletonGroup label="Loading users" className="space-y-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4"
        >
          <Skeleton className="size-10 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-52 max-w-full" />
          </div>
          <Skeleton className="hidden h-9 w-36 sm:block" />
        </div>
      ))}
    </SkeletonGroup>
  );
}
