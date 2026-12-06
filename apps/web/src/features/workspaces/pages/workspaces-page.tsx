import { useState } from 'react';
import { Link } from 'react-router';
import { Building2, FolderKanban, Plus, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { humanize } from '@/lib/utils';
import { CreateWorkspaceDialog } from '../components/create-workspace-dialog';
import { useWorkspaces } from '../hooks';

export default function WorkspacesPage() {
  const [creating, setCreating] = useState(false);
  const { data: workspaces, isPending, error, refetch } = useWorkspaces();

  return (
    <div className="mx-auto max-w-6xl p-6 lg:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Workspaces</h1>
          <p className="mt-1 text-sm text-slate-500">Choose a workspace or create a new one.</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus className="h-4 w-4" aria-hidden />
          New workspace
        </Button>
      </div>

      {isPending ? (
        <Spinner />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : workspaces.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-10 w-10" />}
          title="No workspaces yet"
          description="Workspaces group your projects and teammates. Create your first one to get started."
          action={<Button onClick={() => setCreating(true)}>Create workspace</Button>}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {workspaces.map((ws) => (
            <li key={ws.id}>
              <Link
                to={`/w/${ws.id}`}
                className="group block h-full rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-md"
              >
                <div className="mb-3 flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-slate-900 group-hover:text-brand-700">
                    {ws.name}
                  </h2>
                  <Badge tone={ws.role === 'OWNER' ? 'brand' : 'slate'}>{humanize(ws.role)}</Badge>
                </div>
                <p className="line-clamp-2 min-h-10 text-sm text-slate-500">
                  {ws.description || 'No description'}
                </p>
                <div className="mt-4 flex gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <FolderKanban className="h-3.5 w-3.5" aria-hidden /> {ws.projectCount} projects
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" aria-hidden /> {ws.memberCount} members
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <CreateWorkspaceDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
