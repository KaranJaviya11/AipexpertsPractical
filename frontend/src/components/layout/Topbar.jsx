import { Menu } from 'lucide-react';
import { IconButton } from '../ui';
import { Logo } from './Sidebar';

/**
 * Sticky top bar. Below `lg` it shows the menu button and logo; `userMenu` is
 * rendered on the right at every size.
 */
export function Topbar({ onOpenMenu, userMenu }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <IconButton icon={Menu} label="Open menu" onClick={onOpenMenu} className="-ml-2 lg:hidden" />
      <div className="lg:hidden">
        <Logo />
      </div>
      <div className="ml-auto flex items-center gap-2">{userMenu}</div>
    </header>
  );
}
