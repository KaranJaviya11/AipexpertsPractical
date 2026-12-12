import { FolderKanban, LayoutDashboard } from 'lucide-react';
import { paths } from '../../utils/paths';

export const NAV_ITEMS = [
  { to: paths.dashboard(), label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: paths.projects(), label: 'Projects', icon: FolderKanban, end: false },
];
