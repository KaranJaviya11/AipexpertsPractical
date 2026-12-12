import { Skeleton, SkeletonGroup } from '../../components/ui';

// Placeholder: project details and members are built in F3.
export default function ProjectDetailsPage() {
  return (
    <SkeletonGroup label="Loading project details" className="grid gap-4 lg:grid-cols-3">
      <Skeleton className="h-48 lg:col-span-2" />
      <Skeleton className="h-48" />
    </SkeletonGroup>
  );
}
