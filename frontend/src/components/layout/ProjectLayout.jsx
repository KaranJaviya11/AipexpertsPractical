import { Info, KanbanSquare, List } from 'lucide-react';
import { Link, Outlet, useParams } from 'react-router';
import { ErrorState, ProjectStatusBadge, Skeleton, SkeletonGroup, Tabs } from '../ui';
import { useProject } from '../../hooks/queries/useProject';
import { paths } from '../../utils/paths';

/** Header (name, key, status) + Board | List | Details tabs for every project page. */
export function ProjectLayout() {
  const { projectId } = useParams();
  const { data: project, isPending, isError, error, refetch } = useProject(projectId);

  if (isError) {
    return <ErrorState error={error} onRetry={refetch} title="Could not open this project" />;
  }

  return (
    <div>
      <div className="mb-4">
        <Link to={paths.projects()} className="text-sm text-slate-500 hover:text-slate-800">
          Projects
        </Link>
        {isPending ? (
          <SkeletonGroup label="Loading project" className="mt-2 flex items-center gap-3">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </SkeletonGroup>
        ) : (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{project.name}</h1>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
              {project.key}
            </span>
            <ProjectStatusBadge status={project.status} />
          </div>
        )}
      </div>

      <Tabs
        className="mb-6"
        tabs={[
          { to: paths.board(projectId), label: 'Board', icon: KanbanSquare },
          { to: paths.list(projectId), label: 'List', icon: List },
          { to: paths.project(projectId), label: 'Details', icon: Info, end: true },
        ]}
      />

      <Outlet />
    </div>
  );
}
