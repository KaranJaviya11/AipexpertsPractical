import { useState } from 'react';
import { Search, UserPlus, UserX } from 'lucide-react';
import { toast } from 'sonner';
import {
  Avatar,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  RoleBadge,
  Skeleton,
  SkeletonGroup,
} from '../../../components/ui';
import { useDebounce } from '../../../hooks/useDebounce';
import { getErrorMessage } from '../../../utils/apiError';
import { useAddMember, useUserSearch } from '../hooks';

function ResultsSkeleton() {
  return (
    <SkeletonGroup label="Searching users" className="divide-y divide-slate-100">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-44" />
          </div>
          <Skeleton className="h-8 w-16" />
        </div>
      ))}
    </SkeletonGroup>
  );
}

/**
 * Search users by name or email and add them to the project. Users who are already
 * members are hidden. Stays open so several people can be added in a row.
 */
export function AddMemberModal({ project, onClose }) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { data, isPending, isError, error, refetch, isFetching } = useUserSearch(debouncedSearch);
  const addMember = useAddMember(project._id);
  const [addingId, setAddingId] = useState(null);

  const memberIds = new Set((project.members ?? []).map((m) => m._id));
  const candidates = (data?.data ?? []).filter((u) => !memberIds.has(u._id));

  const handleAdd = async (user) => {
    setAddingId(user._id);
    try {
      await addMember.mutateAsync(user._id);
      toast.success(`${user.name} was added to ${project.key}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAddingId(null);
    }
  };

  const renderResults = () => {
    if (isPending) {
      return <ResultsSkeleton />;
    }
    if (isError) {
      return <ErrorState error={error} onRetry={refetch} title="Could not search users" />;
    }
    if (candidates.length === 0) {
      return (
        <EmptyState
          icon={UserX}
          title={debouncedSearch.trim() ? 'No users found' : 'No one else to add'}
          description={
            debouncedSearch.trim()
              ? 'No user who is not already a member matches this search.'
              : 'Search by name or email to find other users.'
          }
        />
      );
    }
    const hasMore = data.total > data.data.length;
    return (
      <>
        <ul className="divide-y divide-slate-100" aria-busy={isFetching || undefined}>
          {candidates.map((user) => (
            <li key={user._id} className="flex items-center gap-3 py-3">
              <Avatar user={user} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="truncate text-sm font-medium text-slate-900">{user.name}</span>
                  <RoleBadge role={user.role} />
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                icon={UserPlus}
                loading={addingId === user._id}
                disabled={Boolean(addingId) && addingId !== user._id}
                onClick={() => handleAdd(user)}
                aria-label={`Add ${user.name}`}
              >
                Add
              </Button>
            </li>
          ))}
        </ul>
        {hasMore && (
          <p className="pt-3 text-center text-xs text-slate-500">
            Showing the first {data.data.length} of {data.total} users. Type a name or email to
            narrow the list.
          </p>
        )}
      </>
    );
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Add member"
      description={`Add people to ${project.name}.`}
      footer={
        <Button variant="secondary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="relative mb-2">
        <label htmlFor="member-search" className="sr-only">
          Search users by name or email
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <Input
          id="member-search"
          type="search"
          placeholder="Search by name or email"
          autoComplete="off"
          maxLength={100}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="pl-9"
          data-autofocus
        />
      </div>
      <div className="min-h-48">{renderResults()}</div>
    </Modal>
  );
}
