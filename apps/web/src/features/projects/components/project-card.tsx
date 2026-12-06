import { Link } from 'react-router';
import { Trash2 } from 'lucide-react';
import type { ProjectDto } from '@taskflow/shared';
import { Button } from '@/components/ui/button';

export function ProjectCard({
  project,
  canDelete,
  onDelete,
}: {
  project: ProjectDto;
  canDelete: boolean;
  onDelete: () => void;
}) {
  return (
    <div className="group relative rounded-2xl border border-slate-200 bg-white transition hover:shadow-md">
      <div className="h-1.5 rounded-t-2xl" style={{ backgroundColor: project.color }} />
      <Link to={`/w/${project.workspaceId}/p/${project.id}`} className="block p-5">
        <div className="mb-1 flex items-center gap-2">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
            {project.key}
          </span>
          <h3 className="truncate font-semibold text-slate-900">{project.name}</h3>
        </div>
        <p className="line-clamp-2 min-h-10 text-sm text-slate-500">
          {project.description || 'No description'}
        </p>
        <p className="mt-3 text-xs text-slate-500">{project.taskCount} tasks</p>
      </Link>
      {canDelete && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label={`Delete project ${project.name}`}
          className="absolute top-4 right-3 opacity-0 group-hover:opacity-100 focus:opacity-100"
        >
          <Trash2 className="h-4 w-4 text-red-500" />
        </Button>
      )}
    </div>
  );
}
