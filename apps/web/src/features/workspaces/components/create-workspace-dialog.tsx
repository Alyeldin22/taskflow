import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router';
import { createWorkspaceSchema } from '@taskflow/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/form-field';
import { useCreateWorkspace } from '../hooks';

export function CreateWorkspaceDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const createWorkspace = useCreateWorkspace();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: { name: '', description: '' },
  });

  const close = () => {
    reset();
    onClose();
  };

  const onSubmit = handleSubmit((values) =>
    createWorkspace.mutate(values, {
      onSuccess: (workspace) => {
        close();
        void navigate(`/w/${workspace.id}`);
      },
    }),
  );

  return (
    <Dialog
      open={open}
      onClose={close}
      title="New workspace"
      description="A home for your team's projects."
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Name" error={errors.name?.message}>
          {(p) => <Input {...p} placeholder="Acme Inc" autoFocus {...register('name')} />}
        </Field>
        <Field label="Description" error={errors.description?.message} hint="Optional">
          {(p) => <Textarea {...p} rows={3} {...register('description')} />}
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={createWorkspace.isPending}>
            Create workspace
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
