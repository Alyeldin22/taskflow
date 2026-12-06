import { useState } from 'react';
import { format } from 'date-fns';
import { Trash2, X } from 'lucide-react';
import {
  TASK_STATUSES,
  type TaskDto,
  type TaskPriority,
  type TaskStatus,
  type UpdateTaskInput,
} from '@taskflow/shared';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { Input, Select, Textarea } from '@/components/ui/form-field';
import { useCan, useMembers, useWorkspace } from '@/features/workspaces/hooks';
import { useAuthStore } from '@/stores/auth.store';
import { useDeleteTask, useMoveTask, useTask, useUpdateTask } from '../hooks';
import { endOfColumn, groupByStatus } from '../lib/board';
import { STATUS_META } from '../lib/meta';
import { CommentSection } from './comment-section';
import { AssigneeOptions, PriorityOptions } from './task-form-fields';

interface TaskDrawerProps {
  taskId: string | null;
  projectId: string;
  workspaceId: string;
  /** Current board tasks, used to place a task at the end of its new column. */
  boardTasks: TaskDto[];
  onClose: () => void;
}

export function TaskDrawer({
  taskId,
  projectId,
  workspaceId,
  boardTasks,
  onClose,
}: TaskDrawerProps) {
  const task = useTask(taskId);

  return (
    <Drawer open={taskId !== null} onClose={onClose} label="Task details">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <span className="font-mono text-sm text-slate-500">{task.data?.identifier ?? '…'}</span>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close task">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {task.isPending ? (
            <Spinner />
          ) : task.error ? (
            <ErrorState error={task.error} />
          ) : (
            // Keyed so local edit state resets when another task is opened.
            <TaskEditor
              key={task.data.id}
              task={task.data}
              projectId={projectId}
              workspaceId={workspaceId}
              boardTasks={boardTasks}
              onDeleted={onClose}
            />
          )}
        </div>
      </div>
    </Drawer>
  );
}

function TaskEditor({
  task,
  projectId,
  workspaceId,
  boardTasks,
  onDeleted,
}: {
  task: TaskDto;
  projectId: string;
  workspaceId: string;
  boardTasks: TaskDto[];
  onDeleted: () => void;
}) {
  const userId = useAuthStore((s) => s.user?.id);
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: members } = useMembers(workspaceId);
  const can = useCan(workspace?.role);

  const updateTask = useUpdateTask();
  const moveTask = useMoveTask(projectId);
  const deleteTask = useDeleteTask(projectId);

  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');

  const save = (input: UpdateTaskInput) => updateTask.mutate({ taskId: task.id, input });

  const saveTitle = () => {
    const next = title.trim();
    if (!next) return setTitle(task.title);
    if (next !== task.title) save({ title: next });
  };

  const changeStatus = (status: TaskStatus) => {
    const position = endOfColumn(groupByStatus(boardTasks)[status], task.id);
    moveTask.mutate({ taskId: task.id, input: { status, position } });
  };

  const canDelete = task.reporter.id === userId || can.manageProjects;
  const descriptionDirty = description !== (task.description ?? '');

  return (
    <div className="space-y-6">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={saveTitle}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        aria-label="Task title"
        maxLength={200}
        className="h-auto border-transparent px-2 py-1 text-xl font-semibold hover:border-slate-300"
      />

      <dl className="grid grid-cols-[110px_1fr] items-center gap-x-4 gap-y-3 text-sm">
        <dt className="text-slate-500">Status</dt>
        <dd>
          <Select
            aria-label="Status"
            value={task.status}
            onChange={(e) => changeStatus(e.target.value as TaskStatus)}
          >
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_META[s].label}
              </option>
            ))}
          </Select>
        </dd>

        <dt className="text-slate-500">Priority</dt>
        <dd>
          <Select
            aria-label="Priority"
            value={task.priority}
            onChange={(e) => save({ priority: e.target.value as TaskPriority })}
          >
            <PriorityOptions />
          </Select>
        </dd>

        <dt className="text-slate-500">Assignee</dt>
        <dd>
          <Select
            aria-label="Assignee"
            value={task.assignee?.id ?? ''}
            onChange={(e) => save({ assigneeId: e.target.value || null })}
          >
            <AssigneeOptions members={members} />
          </Select>
        </dd>

        <dt className="text-slate-500">Due date</dt>
        <dd>
          <Input
            type="date"
            aria-label="Due date"
            value={task.dueDate ? task.dueDate.slice(0, 10) : ''}
            onChange={(e) => save({ dueDate: e.target.value ? new Date(e.target.value) : null })}
          />
        </dd>

        <dt className="text-slate-500">Reporter</dt>
        <dd className="flex items-center gap-2">
          <Avatar user={task.reporter} size="sm" />
          {task.reporter.name}
        </dd>

        <dt className="text-slate-500">Created</dt>
        <dd className="text-slate-700">{format(new Date(task.createdAt), 'PPp')}</dd>
      </dl>

      <div className="space-y-2">
        <label htmlFor="task-description" className="text-sm font-semibold text-slate-700">
          Description
        </label>
        <Textarea
          id="task-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add more detail…"
          rows={5}
        />
        {descriptionDirty && (
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDescription(task.description ?? '')}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              loading={updateTask.isPending}
              onClick={() => save({ description: description.trim() || null })}
            >
              Save
            </Button>
          </div>
        )}
      </div>

      <hr className="border-slate-200" />

      <CommentSection taskId={task.id} projectId={projectId} isAdmin={can.manageProjects} />

      {canDelete && (
        <div className="border-t border-slate-200 pt-4">
          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:bg-red-50 hover:text-red-700"
            loading={deleteTask.isPending}
            onClick={() => {
              if (window.confirm(`Delete ${task.identifier}? This cannot be undone.`)) {
                deleteTask.mutate(task.id, { onSuccess: onDeleted });
              }
            }}
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            Delete task
          </Button>
        </div>
      )}
    </div>
  );
}
