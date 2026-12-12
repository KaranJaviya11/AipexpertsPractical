import clsx from 'clsx';
import { Link, NavLink } from 'react-router';
import { navItemsFor } from './navigation';
import { useAuth } from '../../hooks/useAuth';
import { paths } from '../../utils/paths';

export function Logo() {
  return (
    <Link to={paths.dashboard()} className="flex items-center gap-2 font-semibold text-slate-900">
      <img src="/favicon.svg" alt="" className="size-7" />
      <span>Mini JIRA</span>
    </Link>
  );
}

/** Navigation links. Used by the desktop sidebar and the mobile menu. */
export function NavLinks({ onNavigate }) {
  const { user } = useAuth();
  return (
    <ul className="space-y-1">
      {navItemsFor(user?.role).map(({ to, label, icon: Icon, end }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
              )
            }
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/** Fixed sidebar, visible from the `lg` breakpoint. */
export function Sidebar() {
  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>
      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-2">
        <NavLinks />
      </nav>
    </aside>
  );
}
