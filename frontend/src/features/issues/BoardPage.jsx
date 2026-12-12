import { useState } from 'react';
import clsx from 'clsx';
import { Plus } from 'lucide-react';
import { Outlet, useLocation, useNavigate, useParams } from 'react-router';
import { Button, ErrorState } from '../../components/ui';
import { useDisclosure } from '../../hooks/useDisclosure';
import { usePermissions } from '../../hooks/usePermissions';
import { useUrlFilters } from '../../hooks/useUrlFilters';
import { ISSUE_STATUSES } from '../../utils/constants';
import { paths } from '../../utils/paths';
import {
  CardSkeletons,
  ColumnHeader,
  columnBodyClass,
  columnShellClass,
} from './board/BoardColumn';
import { BoardView, boardGridClass } from './board/BoardView';
import { IssueFilters } from './board/IssueFilters';
import { BOARD_FILTER_KEYS, pickFilters } from './board/filters';
import { useBoardQuery } from './board/useBoard';
import { CreateIssueModal } from './create/CreateIssueModal';

function BoardSkeleton() {
  return (
    <div className={boardGridClass} aria-busy="true">
      {ISSUE_STATUSES.map((status) => (
        <div key={status.value} className={columnShellClass}>
          <ColumnHeader status={status} />
          <div className={columnBodyClass}>
            <CardSkeletons count={3} label={`Loading ${status.label}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** JIRA-style board. Keep the <Outlet />: issue details open over the board as a drawer. */
export default function BoardPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const can = usePermissions();
  const createDialog = useDisclosure();
  const { filters, setFilter, resetFilters } = useUrlFilters();

  const boardFilters = pickFilters(filters, BOARD_FILTER_KEYS);
  const boardKey = JSON.stringify([projectId, boardFilters]);
  const boardQuery = useBoardQuery(projectId, boardFilters);

  // The filters whose columns are on screen. While new filters load, the previous
  // board stays (dimmed) instead of flashing skeletons.
  const [shown, setShown] = useState(null);
  if (boardQuery.isSuccess && !boardQuery.isPlaceholderData && shown?.key !== boardKey) {
    setShown({ key: boardKey, projectId, filters: boardFilters });
  }
  const canShowBoard = shown?.projectId === projectId && boardQuery.data;
  const isSwitching = boardQuery.isPlaceholderData && boardQuery.isFetching;

  const openIssue = (issue) =>
    navigate({ pathname: paths.issue(projectId, issue._id, 'board'), search: location.search });

  let content;
  if (boardQuery.isError) {
    content = (
      <ErrorState
        error={boardQuery.error}
        onRetry={() => boardQuery.refetch()}
        title="Could not load the board"
      />
    );
  } else if (!canShowBoard) {
    content = <BoardSkeleton />;
  } else {
    content = (
      <div
        aria-busy={isSwitching || undefined}
        className={clsx('transition-opacity', isSwitching && 'pointer-events-none opacity-60')}
      >
        <BoardView
          key={shown.key}
          projectId={projectId}
          filters={shown.filters}
          board={boardQuery.data}
          boardUpdatedAt={boardQuery.dataUpdatedAt}
          onOpen={openIssue}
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
        />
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
