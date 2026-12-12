import { useNavigate, useParams } from 'react-router';
import { Drawer, SkeletonGroup, SkeletonText, Skeleton } from '../../components/ui';
import { SectionErrorBoundary } from '../../components/errors/SectionErrorBoundary';

/**
 * Placeholder: issue details are built in F5.
 * Rendered as a child route of the board/list, so the board stays behind the drawer.
 * Closing goes back to the parent route.
 */
export default function IssueDetailsRoute() {
  const navigate = useNavigate();
  const { issueId } = useParams();
  const close = () => navigate('../..', { relative: 'path' });

  return (
    <Drawer isOpen onClose={close} title="Issue">
      <SectionErrorBoundary title="Could not show this issue" resetKeys={[issueId]} className="m-4">
        <SkeletonGroup label="Loading issue" className="space-y-6 p-4 sm:p-6">
          <Skeleton className="h-7 w-3/4" />
          <SkeletonText lines={4} />
          <Skeleton className="h-32" />
        </SkeletonGroup>
      </SectionErrorBoundary>
    </Drawer>
  );
}
