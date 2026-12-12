import clsx from 'clsx';
import { UserRound } from 'lucide-react';
import { initials } from '../../utils/format';

const COLORS = [
  'bg-blue-100 text-blue-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-800',
  'bg-violet-100 text-violet-700',
  'bg-rose-100 text-rose-700',
  'bg-cyan-100 text-cyan-800',
];

const SIZES = { xs: 'size-6 text-[10px]', sm: 'size-8 text-xs', md: 'size-10 text-sm' };

const colorFor = (name = '') =>
  COLORS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % COLORS.length];

/** Initials avatar. Without a user it shows an "unassigned" placeholder. */
export function Avatar({ user, size = 'sm', className }) {
  if (!user) {
    return (
      <span
        title="Unassigned"
        className={clsx(
          'inline-flex shrink-0 items-center justify-center rounded-full border border-dashed border-slate-300 text-slate-400',
          SIZES[size],
          className,
        )}
      >
        <UserRound className="size-1/2" aria-label="Unassigned" />
      </span>
    );
  }
  return (
    <span
      title={user.name}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        colorFor(user.name),
        SIZES[size],
        className,
      )}
    >
      <span aria-hidden="true">{initials(user.name)}</span>
      <span className="sr-only">{user.name}</span>
    </span>
  );
}
