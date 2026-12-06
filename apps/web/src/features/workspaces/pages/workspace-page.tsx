import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { FolderKanban, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { CreateProjectDialog } from '@/features/projects/components/create-project-dialog';
import { ProjectCard } from '@/features/projects/components/project-card';
import { useDeleteProject, useProjects } from '@/features/projects/hooks';
import { MembersPanel } from '../components/members-panel';
import { useCan, useDeleteWorkspace, useWorkspace } from '../hooks';

export default function WorkspacePage() {
  const { workspaceId = '' } = useParams();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);

  const workspace = useWorkspace(workspaceId);
  const projects = useProjects(workspaceId);
  const deleteProject = useDeleteProject(workspaceId);
  const deleteWorkspace = useDeleteWorkspace();
  const can = useCan(workspace.data?.role);

  if (workspace.isPending) return <Spinner />;
  if (workspace.error)
    return (
      <div className="p-8">
        <ErrorState error={workspace.error} />
      </div>
    );
  const ws = workspace.data;

  const handleDeleteWorkspace = () => {
    if (!window.confirm(`Delete "${ws.name}" and all its projects? This cannot be undone.`)) return;
    deleteWorkspace.mutate(ws.id, { onSuccess: () => void navigate('/workspaces') });
  };

  return (
    <div className="mx-auto max-w-6xl p-6 lg:p-8">
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{ws.name}</h1>
          {ws.description && <p className="mt-1 text-sm text-slate-500">{ws.description}</p>}
        </div>
        <div className="flex gap-2">
          {can.deleteWorkspace && (
            <Button
              variant="secondary"
              onClick={handleDeleteWorkspace}
              loading={deleteWorkspace.isPending}
            >
              <Trash2 className="h-4 w-4 text-red-500" aria-hidden />
              Delete
            </Button>
          )}
          {can.manageProjects && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" aria-hidden />
              New project
            </Button>
          )}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <section aria-labelledby="projects-heading">
          <h2 id="projects-heading" className="mb-4 text-sm font-semibold text-slate-700">
            Projects
          </h2>
          {projects.isPending ? (
            <Spinner />
          ) : projects.error ? (
            <ErrorState error={projects.error} onRetry={() => void projects.refetch()} />
          ) : projects.data.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="h-10 w-10" />}
              title="No projects yet"
              description={
                can.manageProjects
                  ? 'Create a project to start tracking tasks on a board.'
                  : 'An admin needs to create the first project.'
              }
              action={
                can.manageProjects && (
                  <Button onClick={() => setCreating(true)}>Create project</Button>
                )
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {projects.data.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  canDelete={can.manageProjects}
                  onDelete={() => {
                    if (window.confirm(`Delete project "${project.name}" and all its tasks?`)) {
                      deleteProject.mutate(project.id);
                    }
                  }}
                />
              ))}
            </div>
          )}
        </section>

        <aside>
          <MembersPanel workspace={ws} />
        </aside>
      </div>

      <CreateProjectDialog workspaceId={ws.id} open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
