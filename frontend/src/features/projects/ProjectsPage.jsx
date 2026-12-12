import { PageHeader } from '../../components/layout/PageHeader';
import { Skeleton, SkeletonGroup } from '../../components/ui';

// Placeholder: the project list is built in F3.
export default function ProjectsPage() {
  return (
    <>
      <PageHeader title="Projects" description="Projects you can access (built in F3)." />
      <SkeletonGroup label="Loading projects" className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </SkeletonGroup>
    </>
  );
}
