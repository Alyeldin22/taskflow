import { TASK_PRIORITIES, type MemberDto } from '@taskflow/shared';
import { PRIORITY_META } from '../lib/meta';

export function PriorityOptions() {
  return (
    <>
      {TASK_PRIORITIES.map((p) => (
        <option key={p} value={p}>
          {PRIORITY_META[p].label}
        </option>
      ))}
    </>
  );
}

export function AssigneeOptions({ members }: { members: MemberDto[] | undefined }) {
  return (
    <>
      <option value="">Unassigned</option>
      {members?.map((m) => (
        <option key={m.user.id} value={m.user.id}>
          {m.user.name}
        </option>
      ))}
    </>
  );
}
