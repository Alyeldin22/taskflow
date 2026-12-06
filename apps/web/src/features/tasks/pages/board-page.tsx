import { useParams } from 'react-router';
import { Spinner } from '@/components/ui/feedback';
import { useProject } from '@/features/projects/hooks';

export default function BoardPage() {
  const { projectId } = useParams();
  const { data: project } = useProject(projectId);

  if (!project) return <Spinner />;
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">{project.name}</h1>
      <p className="mt-2 text-sm text-slate-500">Board coming soon.</p>
    </div>
  );
}
