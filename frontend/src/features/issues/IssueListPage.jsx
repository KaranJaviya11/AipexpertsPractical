import { Outlet } from 'react-router';
import { Skeleton, SkeletonGroup } from '../../components/ui';

// Placeholder: the paginated issue list is built in F4/F6. Keep the <Outlet /> for issue details.
export default function IssueListPage() {
  return (
    <>
      <SkeletonGroup label="Loading issues" className="space-y-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-12" />
        ))}
      </SkeletonGroup>
      <Outlet />
    </>
  );
}
