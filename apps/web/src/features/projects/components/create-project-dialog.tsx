import type { ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createProjectSchema } from '@taskflow/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/form-field';
import { cn } from '@/lib/utils';
import { useCreateProject } from '../hooks';

const COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6'];

/** Suggests a key from the name: "Mobile App" → "MA", "Website" → "WEB". */
function suggestKey(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const raw =
    words.length > 1 ? words.map((w) => w[0]).join('') : (words[0] ?? '').slice(0, 3);
  return raw.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 10);
}

export function CreateProjectDialog({
  workspaceId,
  open,
  onClose,
}: {
  workspaceId: string;
  open: boolean;
  onClose: () => void;
}) {
  const createProject = useCreateProject(workspaceId);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    getFieldState,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { name: '', key: '', description: '', color: COLORS[0] },
  });
  const color = watch('color');

  const close = () => {
    reset();
    onClose();
  };

  const onSubmit = handleSubmit((values) => createProject.mutate(values, { onSuccess: close }));

  return (
    <Dialog open={open} onClose={close} title="New project">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Name" error={errors.name?.message}>
          {(p) => (
            <Input
              {...p}
              autoFocus
              placeholder="Website relaunch"
              {...register('name', {
                onChange: (e: ChangeEvent<HTMLInputElement>) => {
                  // Keep suggesting a key until the user edits it themselves.
                  if (!getFieldState('key').isDirty) {
                    setValue('key', suggestKey(e.target.value));
                  }
                },
              })}
            />
          )}
        </Field>
        <Field
          label="Key"
          error={errors.key?.message}
          hint="Prefix for task ids, e.g. WEB-12"
        >
          {(p) => (
            <Input
              {...p}
              className="uppercase"
              maxLength={10}
              {...register('key')}
            />
          )}
        </Field>
        <Field label="Description" error={errors.description?.message} hint="Optional">
          {(p) => <Textarea {...p} rows={2} {...register('description')} />}
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-slate-700">Color</legend>
          <div className="flex gap-2">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setValue('color', c)}
                aria-label={`Color ${c}`}
                aria-pressed={color === c}
                className={cn(
                  'h-7 w-7 rounded-full ring-offset-2 transition',
                  color === c && 'ring-2 ring-slate-900',
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={createProject.isPending}>
            Create project
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
