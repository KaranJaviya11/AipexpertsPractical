import { useParams } from 'react-router';
import { SectionErrorBoundary } from '../../components/errors/SectionErrorBoundary';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/ui';
import { useDisclosure } from '../../hooks/useDisclosure';
import { useProject } from '../../hooks/queries/useProject';
import { usePermissions } from '../../hooks/usePermissions';
import { MembersPanel } from './components/MembersPanel';
import { ProjectFormModal } from './components/ProjectFormModal';
import { ProjectOverview } from './components/ProjectOverview';

function DetailsSkeleton() {
  return (
    <SkeletonGroup label="Loading project details" className="grid gap-4 xl:grid-cols-3 xl:gap-6">
      <div className="rounded-lg border border-slate-200 bg-white p-5 xl:col-span-2">
        <Skeleton className="h-5 w-24" />
        <SkeletonText lines={3} className="mt-5" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <Skeleton className="h-5 w-24" />
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="mt-4 flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-40" />
            </div>
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}

/** Project overview (2/3) and members (1/3) from xl; stacked below (members get full width). */
export default function ProjectDetailsPage() {
  const { projectId } = useParams();
  const { data: project, isPending, isError } = useProject(projectId);
  const can = usePermissions();
  const editModal = useDisclosure();

  if (isPending) {
    return <DetailsSkeleton />;
  }
  if (isError) {
    // ProjectLayout already shows the error with a retry button.
    return null;
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-3 xl:gap-6">
      <div className="min-w-0 xl:col-span-2">
        <SectionErrorBoundary title="Project overview failed to load">
          <ProjectOverview project={project} canEdit={can.manageProjects} onEdit={editModal.open} />
        </SectionErrorBoundary>
      </div>
      <div className="min-w-0">
        <SectionErrorBoundary title="Members failed to load">
          <MembersPanel project={project} canManage={can.manageProjects} />
        </SectionErrorBoundary>
      </div>

      {editModal.isOpen && <ProjectFormModal project={project} onClose={editModal.close} />}
    </div>
  );
}
