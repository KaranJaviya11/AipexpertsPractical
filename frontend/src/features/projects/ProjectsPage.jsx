import { FolderPlus, Plus, Search, SearchX } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button, EmptyState, ErrorState, Input, Pagination, Select } from '../../components/ui';
import { SectionErrorBoundary } from '../../components/errors/SectionErrorBoundary';
import { useDisclosure } from '../../hooks/useDisclosure';
import { usePermissions } from '../../hooks/usePermissions';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { DEFAULT_PAGE_SIZE, PROJECT_STATUSES } from '../../utils/constants';
import { ProjectFormModal } from './components/ProjectFormModal';
import { ProjectList, ProjectListSkeleton } from './components/ProjectList';
import { useProjects } from './hooks';
import { useDebouncedSearchFilter } from '../../hooks/useDebouncedSearchFilter';

const FILTER_DEFAULTS = { search: '', status: '', page: '1' };

const toPage = (value) => {
  const page = Number.parseInt(value, 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
};

export default function ProjectsPage() {
  const can = usePermissions();
  const createModal = useDisclosure();
  const { filters, setFilter, resetFilters } = useUrlFilters(FILTER_DEFAULTS);
  const [searchInput, setSearchInput] = useDebouncedSearchFilter(filters.search, (value) =>
    setFilter('search', value),
  );

  const page = toPage(filters.page);
  const validStatus = PROJECT_STATUSES.some((s) => s.value === filters.status)
    ? filters.status
    : '';
  const { data, isPending, isError, error, refetch, isPlaceholderData } = useProjects({
    search: filters.search,
    status: validStatus,
    page,
    limit: DEFAULT_PAGE_SIZE,
  });

  const hasFilters = Boolean(filters.search || validStatus);

  const clearFilters = () => {
    setSearchInput('');
    resetFilters();
  };

  const renderContent = () => {
    if (isPending) {
      return <ProjectListSkeleton />;
    }
    if (isError) {
      return <ErrorState error={error} onRetry={refetch} title="Could not load projects" />;
    }
    if (data.total === 0 && !hasFilters) {
      return can.manageProjects ? (
        <EmptyState
          icon={FolderPlus}
          title="No projects yet"
          description="Create the first project to start tracking issues."
          action={
            <Button icon={Plus} onClick={createModal.open}>
              New project
            </Button>
          }
        />
      ) : (
        <EmptyState
          icon={FolderPlus}
          title="You are not a member of any project yet"
          description="Ask an admin to add you to a project. It will show up here."
        />
      );
    }
    if (data.data.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title="No projects match your filters"
          description="Try a different name or key, or clear the filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      );
    }
    return (
      <div
        className={isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}
        aria-busy={isPlaceholderData || undefined}
      >
        <ProjectList projects={data.data} />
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
        title="Projects"
        description={
          can.manageProjects ? 'All projects in the workspace.' : 'Projects you are a member of.'
        }
        actions={
          can.manageProjects && (
            <Button icon={Plus} onClick={createModal.open}>
              New project
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 sm:max-w-sm">
          <label htmlFor="project-search" className="sr-only">
            Search projects
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <Input
            id="project-search"
            type="search"
            placeholder="Search by name or key"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            maxLength={100}
            className="pl-9"
          />
        </div>
        <div className="sm:w-48">
          <label htmlFor="project-status" className="sr-only">
            Filter by status
          </label>
          <Select
            id="project-status"
            placeholder="All statuses"
            options={PROJECT_STATUSES}
            value={validStatus}
            onChange={(event) => setFilter('status', event.target.value)}
          />
        </div>
      </div>

      <SectionErrorBoundary title="The project list failed to load" resetKeys={[filters]}>
        {renderContent()}
      </SectionErrorBoundary>

      {createModal.isOpen && <ProjectFormModal onClose={createModal.close} />}
    </>
  );
}
