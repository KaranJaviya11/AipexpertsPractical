import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, MonitorSmartphone } from 'lucide-react';
import { Avatar, RoleBadge, Spinner } from '../ui';
import { useAuth } from '../../hooks/useAuth';
import { useDisclosure } from '../../hooks/useDisclosure';

/** Avatar button with a dropdown: user info, log out, log out of all devices. */
export function UserMenu() {
  const { user, logout } = useAuth();
  const menu = useDisclosure();
  const { isOpen, close } = menu;
  const containerRef = useRef(null);
  const [pending, setPending] = useState(null);

  // Close on click outside or Escape.
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const onPointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        close();
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        close();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, close]);

  if (!user) {
    return null;
  }

  const handleLogout = async (allDevices) => {
    setPending(allDevices ? 'all' : 'one');
    await logout({ allDevices });
  };

  const itemClass =
    'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-60';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={menu.toggle}
        aria-label={`Account menu for ${user.name}`}
        aria-haspopup="menu"
        aria-expanded={menu.isOpen}
        className="flex items-center gap-2 rounded-full p-1 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 sm:rounded-md sm:pr-2"
      >
        <Avatar user={user} size="sm" />
        <span className="hidden max-w-40 truncate text-sm font-medium text-slate-700 sm:block">
          {user.name}
        </span>
        <ChevronDown className="hidden size-4 text-slate-400 sm:block" aria-hidden="true" />
      </button>

      {menu.isOpen && (
        <div
          role="menu"
          className="absolute right-0 z-40 mt-2 w-64 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
        >
          <div className="border-b border-slate-100 px-3 py-2.5">
            <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <div className="mt-2">
              <RoleBadge role={user.role} />
            </div>
          </div>
          <div className="pt-1">
            <button
              type="button"
              role="menuitem"
              className={itemClass}
              disabled={Boolean(pending)}
              onClick={() => handleLogout(false)}
            >
              {pending === 'one' ? <Spinner /> : <LogOut className="size-4" aria-hidden="true" />}
              Log out
            </button>
            <button
              type="button"
              role="menuitem"
              className={itemClass}
              disabled={Boolean(pending)}
              onClick={() => handleLogout(true)}
            >
              {pending === 'all' ? (
                <Spinner />
              ) : (
                <MonitorSmartphone className="size-4" aria-hidden="true" />
              )}
              Log out of all devices
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
