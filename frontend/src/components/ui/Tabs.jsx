import clsx from 'clsx';
import { NavLink } from 'react-router';

/**
 * Navigation tabs (each tab is a link), e.g. Board | List | Details.
 * @param {{ tabs: Array<{ to: string, label: string, end?: boolean, icon?: React.ElementType }> }} props
 */
export function Tabs({ tabs, className }) {
  return (
    <nav
      className={clsx('-mb-px flex gap-1 overflow-x-auto border-b border-slate-200', className)}
      aria-label="Sections"
    >
      {tabs.map(({ to, label, end, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            clsx(
              'inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap',
              isActive
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800',
            )
          }
        >
          {Icon && <Icon className="size-4" aria-hidden="true" />}
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
