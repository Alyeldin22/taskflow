import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserMinus } from 'lucide-react';
import { addMemberSchema, type MemberDto, type WorkspaceDto } from '@taskflow/shared';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ErrorState, Spinner } from '@/components/ui/feedback';
import { Input, Select } from '@/components/ui/form-field';
import { humanize } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth.store';
import { useAddMember, useCan, useMembers, useRemoveMember, useUpdateMemberRole } from '../hooks';

function InviteForm({ workspaceId }: { workspaceId: string }) {
  const addMember = useAddMember(workspaceId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(addMemberSchema),
    defaultValues: { email: '', role: 'MEMBER' as const },
  });

  const onSubmit = handleSubmit((values) => addMember.mutate(values, { onSuccess: () => reset() }));

  return (
    <form onSubmit={onSubmit} className="space-y-2 border-b border-slate-100 p-4" noValidate>
      <div className="flex gap-2">
        <Input
          type="email"
          placeholder="teammate@company.com"
          aria-label="Email of the person to add"
          aria-invalid={Boolean(errors.email)}
          {...register('email')}
        />
        <Select aria-label="Role" className="w-32" {...register('role')}>
          <option value="MEMBER">Member</option>
          <option value="ADMIN">Admin</option>
        </Select>
      </div>
      {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
      <Button
        type="submit"
        size="sm"
        loading={addMember.isPending}
        className="w-full justify-center"
      >
        Add member
      </Button>
    </form>
  );
}

function MemberRow({
  member,
  workspace,
  isSelf,
}: {
  member: MemberDto;
  workspace: WorkspaceDto;
  isSelf: boolean;
}) {
  const can = useCan(workspace.role);
  const updateRole = useUpdateMemberRole(workspace.id);
  const removeMember = useRemoveMember(workspace.id);
  const isOwner = member.role === 'OWNER';
  const canRemove = !isOwner && (can.manageMembers || isSelf);

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <Avatar user={member.user} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">
          {member.user.name} {isSelf && <span className="text-slate-400">(you)</span>}
        </p>
        <p className="truncate text-xs text-slate-500">{member.user.email}</p>
      </div>

      {can.changeRoles && !isOwner ? (
        <Select
          aria-label={`Role of ${member.user.name}`}
          className="h-8 w-28 text-xs"
          value={member.role}
          disabled={updateRole.isPending}
          onChange={(e) =>
            updateRole.mutate({
              userId: member.user.id,
              role: e.target.value as 'ADMIN' | 'MEMBER',
            })
          }
        >
          <option value="MEMBER">Member</option>
          <option value="ADMIN">Admin</option>
        </Select>
      ) : (
        <Badge tone={isOwner ? 'brand' : 'slate'}>{humanize(member.role)}</Badge>
      )}

      {canRemove && (
        <Button
          variant="ghost"
          size="icon"
          loading={removeMember.isPending}
          aria-label={isSelf ? 'Leave workspace' : `Remove ${member.user.name}`}
          onClick={() => {
            const msg = isSelf ? 'Leave this workspace?' : `Remove ${member.user.name}?`;
            if (window.confirm(msg)) removeMember.mutate(member.user.id);
          }}
        >
          {!removeMember.isPending && <UserMinus className="h-4 w-4 text-slate-500" />}
        </Button>
      )}
    </li>
  );
}

export function MembersPanel({ workspace }: { workspace: WorkspaceDto }) {
  const currentUserId = useAuthStore((s) => s.user?.id);
  const can = useCan(workspace.role);
  const members = useMembers(workspace.id);

  return (
    <section
      aria-labelledby="members-heading"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
    >
      <h2
        id="members-heading"
        className="border-b border-slate-100 px-4 py-3 text-sm font-semibold"
      >
        Members {members.data && <span className="text-slate-400">· {members.data.length}</span>}
      </h2>
      {can.manageMembers && <InviteForm workspaceId={workspace.id} />}
      {members.isPending ? (
        <Spinner />
      ) : members.error ? (
        <div className="p-4">
          <ErrorState error={members.error} onRetry={() => void members.refetch()} />
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {members.data.map((m) => (
            <MemberRow
              key={m.user.id}
              member={m}
              workspace={workspace}
              isSelf={m.user.id === currentUserId}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
