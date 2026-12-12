import { useEffect } from 'react';
import clsx from 'clsx';
import { Plus, SearchX } from 'lucide-react';
import { Outlet, useLocation, useNavigate, useParams } from 'react-router';
import { Button, EmptyState, ErrorState, Pagination, Select } from '../../components/ui';
import { useDisclosure } from '../../hooks/useDisclosure';
import { usePermissions } from '../../hooks/usePermissions';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { DEFAULT_PAGE_SIZE, ISSUE_STATUSES } from '../../utils/constants';
import { paths } from '../../utils/paths';
import { IssueFilters } from './board/IssueFilters';
import { BOARD_FILTER_KEYS, pickFilters } from './board/filters';
import { CreateIssueModal } from './create/CreateIssueModal';
import { IssueCardList, IssueResultsSkeleton, IssueTable } from './list/IssueResults';
import { DEFAULT_SORT, SORT_OPTIONS } from './list/sortOptions';
import { useIssueList } from './list/useIssueList';

const toPage = (value) => {
  const page = Number.parseInt(value, 10);
  return Number.isFinite(page) && page > 0 ? page : 1;
};

/** Paginated, filterable, sortable issue list. Keep the <Outlet /> for issue details. */
export default function IssueListPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const can = usePermissions();
  const createDialog = useDisclosure();
  const { filters, setFilter, setFilters, resetFilters } = useUrlFilters();

  const sort = {
    sortBy: filters.sortBy ?? DEFAULT_SORT.sortBy,
    order: filters.order ?? DEFAULT_SORT.order,
  };
  const page = toPage(filters.page);
  const params = {
    ...pickFilters(filters, [...BOARD_FILTER_KEYS, 'status']),
    ...sort,
    page,
    limit: DEFAULT_PAGE_SIZE,
  };

  const { data, isPending, isError, error, refetch, isPlaceholderData, isFetching } = useIssueList(
    projectId,
    params,
  );

  // e.g. the last page became empty after filtering elsewhere: go to the real last page.
  const totalPages = data?.totalPages;
  useEffect(() => {
    if (!isPlaceholderData && totalPages && page > totalPages) {
      setFilter('page', totalPages);
    }
  }, [isPlaceholderData, totalPages, page, setFilter]);

  const changeSort = (sortBy, order) =>
    setFilters({
      sortBy: sortBy === DEFAULT_SORT.sortBy ? '' : sortBy,
      // keep "order" in the URL unless both are the defaults
      order: sortBy === DEFAULT_SORT.sortBy && order === DEFAULT_SORT.order ? '' : order,
    });

  const issueLink = (issue) => ({
    pathname: paths.issue(projectId, issue._id, 'list'),
    search: location.search,
  });
  const openIssue = (issue) => navigate(issueLink(issue));

  const hasFilters = Object.keys(pickFilters(filters, [...BOARD_FILTER_KEYS, 'status'])).length;

  let content;
  if (isError) {
    content = <ErrorState error={error} onRetry={() => refetch()} title="Could not load issues" />;
  } else if (isPending) {
    content = <IssueResultsSkeleton />;
  } else if (data.data.length === 0) {
    content = hasFilters ? (
      <EmptyState
        icon={SearchX}
        title="No issues match these filters"
        description="Try other filters or clear them."
        action={
          <Button variant="secondary" onClick={resetFilters}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState
        title="No issues yet"
        description="Create the first issue of this project."
        action={
          can.createIssue && (
            <Button icon={Plus} onClick={createDialog.open}>
              Create issue
            </Button>
          )
        }
      />
    );
  } else {
    const isPaging = isPlaceholderData && isFetching;
    content = (
      <div className="space-y-4">
        <div
          aria-busy={isPaging || undefined}
          className={clsx('transition-opacity', isPaging && 'opacity-60')}
        >
          <IssueTable
            issues={data.data}
            issueLink={issueLink}
            onOpen={openIssue}
            sort={sort}
            onSort={changeSort}
          />
          <IssueCardList issues={data.data} issueLink={issueLink} />
        </div>
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          onPageChange={(next) => setFilter('page', next)}
          disabled={isPaging}
        />
      </div>
    );
  }

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        {can.createIssue && (
          <Button icon={Plus} onClick={createDialog.open} className="self-start lg:order-last">
            Create issue
          </Button>
        )}
        <IssueFilters
          projectId={projectId}
          filters={filters}
          setFilter={setFilter}
          resetFilters={resetFilters}
        >
          <Select
            aria-label="All statuses"
            value={filters.status ?? ''}
            onChange={(event) => setFilter('status', event.target.value)}
            options={ISSUE_STATUSES}
            placeholder="All statuses"
            className="w-full sm:w-auto sm:min-w-36"
          />
          <Select
            aria-label="Sort by"
            value={`${sort.sortBy}:${sort.order}`}
            onChange={(event) => changeSort(...event.target.value.split(':'))}
            options={SORT_OPTIONS}
            className="w-full sm:w-auto sm:min-w-44"
          />
        </IssueFilters>
      </div>

      {content}

      <CreateIssueModal
        isOpen={createDialog.isOpen}
        onClose={createDialog.close}
        projectId={projectId}
      />
      <Outlet />
    </>
  );
}
