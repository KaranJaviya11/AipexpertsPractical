import { Pencil } from 'lucide-react';
import { Button, ProjectStatusBadge } from '../../../components/ui';
import { formatDateTime } from '../../../utils/format';
import { Panel } from './Panel';

function Detail({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="mt-1 text-sm break-words text-slate-900">{children}</dd>
    </div>
  );
}

/** Description and facts about the project. ADMIN gets an "Edit project" button. */
export function ProjectOverview({ project, canEdit, onEdit }) {
  return (
    <Panel
      title="Overview"
      action={
        canEdit && (
          <Button variant="secondary" size="sm" icon={Pencil} onClick={onEdit}>
            Edit project
          </Button>
        )
      }
    >
      <div>
        <h3 className="text-xs font-medium tracking-wide text-slate-500 uppercase">Description</h3>
        {project.description ? (
          <p className="mt-1 text-sm break-words whitespace-pre-wrap text-slate-700">
            {project.description}
          </p>
        ) : (
          <p className="mt-1 text-sm text-slate-400 italic">No description.</p>
        )}
      </div>

      <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 xl:grid-cols-3">
        <Detail label="Status">
          <ProjectStatusBadge status={project.status} />
        </Detail>
        <Detail label="Key">
          <span className="font-mono">{project.key}</span>
        </Detail>
        <Detail label="Created by">{project.createdBy?.name ?? '—'}</Detail>
        <Detail label="Created">{formatDateTime(project.createdAt)}</Detail>
        <Detail label="Last updated">{formatDateTime(project.updatedAt)}</Detail>
      </dl>
    </Panel>
  );
}
