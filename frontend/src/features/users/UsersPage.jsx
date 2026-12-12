import { useState } from 'react';
import { Search, SearchX } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/layout/PageHeader';
import { SectionErrorBoundary } from '../../components/errors/SectionErrorBoundary';
import { Button, EmptyState, ErrorState, Input, Pagination, Select } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useDebouncedSearchFilter } from '../../hooks/useDebouncedSearchFilter';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { getErrorMessage } from '../../utils/apiError';
import { DEFAULT_PAGE_SIZE, ROLE_OPTIONS, findOption } from '../../utils/constants';
import { ChangeRoleDialog } from './components/ChangeRoleDialog';
import { UserList, UserListSkeleton } from './components/UserList';
import { useChangeRole, useUsers } from './hooks';

const FILTER_DEFAULTS = { search: '', role: '', page: '1' };

const toPage = (value) => {
  const page = Number.parseInt(value, 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
};

/** ADMIN: list users and change their role (route is guarded by RequireRole). */
export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { filters, setFilter, resetFilters } = useUrlFilters(FILTER_DEFAULTS);
  const [searchInput, setSearchInput] = useDebouncedSearchFilter(filters.search, (value) =>
    setFilter('search', value),
  );
  const [change, setChange] = useState(null); // { user, role } waiting for confirmation
  const changeRole = useChangeRole();

  const page = toPage(filters.page);
  const role = ROLE_OPTIONS.some((r) => r.value === filters.role) ? filters.role : '';
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useUsers({
    search: filters.search,
    role,
    page,
    limit: DEFAULT_PAGE_SIZE,
  });

  const hasFilters = Boolean(filters.search || role);

  const clearFilters = () => {
    setSearchInput('');
    resetFilters();
  };

  const confirmChange = async () => {
    const { user, role: newRole } = change;
    try {
      await changeRole.mutateAsync({ userId: user._id, role: newRole });
      const label = findOption(ROLE_OPTIONS, newRole).label;
      toast.success(`${user.name} is now ${/^[AEIOU]/.test(label) ? 'an' : 'a'} ${label}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChange(null);
    }
  };

  const renderContent = () => {
    if (isPending) {
      return <UserListSkeleton />;
    }
    if (isError) {
      return <ErrorState error={error} onRetry={refetch} title="Could not load users" />;
    }
    if (data.data.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title={hasFilters ? 'No users match your filters' : 'No users yet'}
          description={hasFilters ? 'Try a different name, email or role.' : undefined}
          action={
            hasFilters && (
              <Button variant="secondary" onClick={clearFilters}>
                Clear filters
              </Button>
            )
          }
        />
      );
    }
    return (
      <div
        className={isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}
        aria-busy={isPlaceholderData || undefined}
      >
        <UserList
          users={data.data}
          currentUserId={currentUser?._id}
          pendingUserId={changeRole.isPending ? change?.user._id : null}
          onRequestChange={(user, newRole) => setChange({ user, role: newRole })}
        />
        <div className="mt-4">
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            total={data.total}
            onPageChange={(next) => setFilter('page', next)}
            disabled={isPlaceholderData}
          />
        </div>
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title="Users"
        description="Manage roles. New accounts start as members; you can't change your own role."
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 sm:max-w-sm">
          <label htmlFor="user-search" className="sr-only">
            Search users
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            id="user-search"
            type="search"
            placeholder="Search by name or email"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            maxLength={100}
            className="pl-9"
          />
        </div>
        <div className="sm:w-44">
          <label htmlFor="user-role" className="sr-only">
            Filter by role
          </label>
          <Select
            id="user-role"
            placeholder="All roles"
            options={ROLE_OPTIONS}
            value={role}
            onChange={(event) => setFilter('role', event.target.value)}
          />
        </div>
      </div>

      <SectionErrorBoundary title="The user list failed to load" resetKeys={[filters]}>
        {renderContent()}
      </SectionErrorBoundary>

      <ChangeRoleDialog
        change={change}
        onClose={() => setChange(null)}
        onConfirm={confirmChange}
        loading={changeRole.isPending}
      />
    </>
  );
}
