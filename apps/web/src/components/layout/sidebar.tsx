import { NavLink, useParams } from 'react-router';
import { BookOpen, FolderKanban, LayoutGrid, ListChecks, Settings2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWorkspaces } from '@/features/workspaces/hooks';
import { useProjects } from '@/features/projects/hooks';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-brand-50 text-brand-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  );

export function Sidebar() {
  const { workspaceId } = useParams();
  const { data: workspaces } = useWorkspaces();
  const { data: projects } = useProjects(workspaceId);
  const current = workspaces?.find((w) => w.id === workspaceId);

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
      <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
        <div className="bg-brand-600 flex h-8 w-8 items-center justify-center rounded-lg text-white">
          <ListChecks className="h-4 w-4" aria-hidden />
        </div>
        <span className="text-lg font-bold tracking-tight">TaskFlow</span>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto p-3" aria-label="Main">
        <NavLink to="/workspaces" end className={linkClass}>
          <LayoutGrid className="h-4 w-4" aria-hidden />
          All workspaces
        </NavLink>

        {current && (
          <div>
            <p className="mb-2 px-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
              {current.name}
            </p>
            <div className="space-y-0.5">
              <NavLink to={`/w/${current.id}`} end className={linkClass}>
                <Settings2 className="h-4 w-4" aria-hidden />
                Overview
              </NavLink>
              {projects?.map((project) => (
                <NavLink
                  key={project.id}
                  to={`/w/${current.id}/p/${project.id}`}
                  className={linkClass}
                >
                  <FolderKanban className="h-4 w-4" style={{ color: project.color }} aria-hidden />
                  <span className="truncate">{project.name}</span>
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <a
          href="/api/docs"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <BookOpen className="h-4 w-4" aria-hidden />
          API docs
        </a>
      </div>
    </aside>
  );
}
