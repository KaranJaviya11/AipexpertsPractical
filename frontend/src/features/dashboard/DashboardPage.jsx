import { PageHeader } from '../../components/layout/PageHeader';
import { Skeleton, SkeletonGroup } from '../../components/ui';

// Placeholder: the dashboard is built in F3.
export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Project and issue statistics (built in F3)." />
      <SkeletonGroup label="Loading dashboard" className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      </SkeletonGroup>
    </>
  );
}
