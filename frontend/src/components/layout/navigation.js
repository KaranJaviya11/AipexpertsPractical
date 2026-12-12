import { FolderKanban, LayoutDashboard, UsersRound } from 'lucide-react';
import { ROLES } from '../../utils/constants';
import { paths } from '../../utils/paths';

/** `roles` (optional): only these roles see the item. Routes are guarded separately. */
export const NAV_ITEMS = [
  { to: paths.dashboard(), label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: paths.projects(), label: 'Projects', icon: FolderKanban, end: false },
  { to: paths.users(), label: 'Users', icon: UsersRound, end: false, roles: [ROLES.ADMIN] },
];

export const navItemsFor = (role) =>
  NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
