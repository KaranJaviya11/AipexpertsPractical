import { Outlet } from 'react-router';
import { ErrorBoundary } from 'react-error-boundary';
import { Drawer } from '../ui';
import { useDisclosure } from '../../hooks/useDisclosure';
import { NavLinks, Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { UserMenu } from './UserMenu';

/**
 * Shell for logged-in pages.
 * - lg and up: fixed sidebar on the left
 * - below lg: top bar with a menu button that opens the navigation drawer
 */
export function AppLayout() {
  const menu = useDisclosure();

  return (
    <div className="min-h-dvh">
      <Sidebar />
      <Drawer isOpen={menu.isOpen} onClose={menu.close} title="Menu" side="left" size="md">
        <nav aria-label="Main" className="p-3">
          <NavLinks onNavigate={menu.close} />
        </nav>
      </Drawer>

      <div className="lg:pl-60">
        <Topbar
          onOpenMenu={menu.open}
          userMenu={
            // If the user menu ever crashes, hide it instead of breaking the page.
            <ErrorBoundary fallback={null}>
              <UserMenu />
            </ErrorBoundary>
          }
        />
        <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
