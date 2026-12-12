import { Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { ProjectStatusBadge, Skeleton, SkeletonGroup } from '../../../components/ui';
import { formatDate } from '../../../utils/format';
import { paths } from '../../../utils/paths';

function KeyChip({ value }) {
  return (
    <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
      {value}
    </span>
  );
}

const memberLabel = (count) => `${count} ${count === 1 ? 'member' : 'members'}`;

/** Phones: one card per project. */
function ProjectCards({ projects }) {
  return (
    <ul className="space-y-3 md:hidden">
      {projects.map((project) => (
        <li key={project._id}>
          <Link
            to={paths.board(project._id)}
            className="block rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900">{project.name}</p>
                <div className="mt-1">
                  <KeyChip value={project.key} />
                </div>
              </div>
              <ProjectStatusBadge status={project.status} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Users className="size-3.5" aria-hidden="true" />
                {memberLabel(project.memberCount ?? 0)}
              </span>
              <span>By {project.createdBy?.name ?? '—'}</span>
              <span>Created {formatDate(project.createdAt)}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** md and up: table. The whole row is clickable; the name is the keyboard-reachable link. */
function ProjectTable({ projects }) {
  const navigate = useNavigate();
  return (
    <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white md:block">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs font-medium tracking-wide text-slate-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Project
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            <th scope="col" className="px-4 py-3">
              Members
            </th>
            <th scope="col" className="hidden px-4 py-3 lg:table-cell">
              Created by
            </th>
            <th scope="col" className="px-4 py-3">
              Created
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {projects.map((project) => (
            <tr
              key={project._id}
              onClick={() => navigate(paths.board(project._id))}
              className="cursor-pointer hover:bg-slate-50"
            >
              <td className="max-w-xs px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Link
                    to={paths.board(project._id)}
                    onClick={(event) => event.stopPropagation()}
                    className="truncate font-medium text-slate-900 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600"
                  >
                    {project.name}
                  </Link>
                  <KeyChip value={project.key} />
                </div>
              </td>
              <td className="px-4 py-3">
                <ProjectStatusBadge status={project.status} />
              </td>
              <td className="px-4 py-3 text-slate-600 tabular-nums">{project.memberCount ?? 0}</td>
              <td className="hidden px-4 py-3 text-slate-600 lg:table-cell">
                {project.createdBy?.name ?? '—'}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                {formatDate(project.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProjectList({ projects }) {
  return (
    <>
      <ProjectCards projects={projects} />
      <ProjectTable projects={projects} />
    </>
  );
}

export function ProjectListSkeleton() {
  return (
    <SkeletonGroup label="Loading projects">
      <div className="space-y-3 md:hidden">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex justify-between gap-3">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="mt-2 h-4 w-12" />
            <Skeleton className="mt-3 h-3 w-48" />
          </div>
        ))}
      </div>
      <div className="hidden rounded-lg border border-slate-200 bg-white md:block">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
          <Skeleton className="h-3 w-1/3" />
        </div>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-6 border-b border-slate-100 px-4 py-3.5">
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-4 w-8" />
            <Skeleton className="hidden h-4 w-24 lg:block" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}
