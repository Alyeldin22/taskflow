import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createTaskSchema, TASK_STATUSES, type TaskStatus } from '@taskflow/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select, Textarea } from '@/components/ui/form-field';
import { useMembers } from '@/features/workspaces/hooks';
import { useCreateTask } from '../hooks';
import { STATUS_META } from '../lib/meta';
import { AssigneeOptions, PriorityOptions } from './task-form-fields';

/** HTML inputs produce strings; the form schema accepts them and converts on submit. */
const formSchema = createTaskSchema.extend({
  assigneeId: z.string().optional(),
  dueDate: z.string().optional(),
});

interface CreateTaskDialogProps {
  projectId: string;
  workspaceId: string;
  /** Column the dialog was opened from; null = closed. */
  initialStatus: TaskStatus | null;
  onClose: () => void;
}

export function CreateTaskDialog({
  projectId,
  workspaceId,
  initialStatus,
  onClose,
}: CreateTaskDialogProps) {
  const createTask = useCreateTask(projectId);
  const { data: members } = useMembers(workspaceId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'TODO' as TaskStatus,
      priority: 'MEDIUM' as const,
      assigneeId: '',
      dueDate: '',
    },
  });

  useEffect(() => {
    if (initialStatus) reset((values) => ({ ...values, status: initialStatus }));
  }, [initialStatus, reset]);

  const close = () => {
    reset();
    onClose();
  };

  const onSubmit = handleSubmit(({ assigneeId, dueDate, description, ...rest }) =>
    createTask.mutate(
      {
        ...rest,
        description: description || undefined,
        assigneeId: assigneeId || null,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
      { onSuccess: close },
    ),
  );

  return (
    <Dialog open={initialStatus !== null} onClose={close} title="New task">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Title" error={errors.title?.message}>
          {(p) => (
            <Input {...p} autoFocus placeholder="What needs to be done?" {...register('title')} />
          )}
        </Field>
        <Field label="Description" error={errors.description?.message} hint="Optional">
          {(p) => <Textarea {...p} rows={3} {...register('description')} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Status">
            {(p) => (
              <Select {...p} {...register('status')}>
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s].label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Priority">
            {(p) => (
              <Select {...p} {...register('priority')}>
                <PriorityOptions />
              </Select>
            )}
          </Field>
          <Field label="Assignee">
            {(p) => (
              <Select {...p} {...register('assigneeId')}>
                <AssigneeOptions members={members} />
              </Select>
            )}
          </Field>
          <Field label="Due date" error={errors.dueDate?.message}>
            {(p) => <Input {...p} type="date" {...register('dueDate')} />}
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" loading={createTask.isPending}>
            Create task
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
