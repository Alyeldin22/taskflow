import type { UserSummaryDto } from '@taskflow/shared';
import { cn, initials } from '@/lib/utils';

const sizes = { sm: 'h-6 w-6 text-[10px]', md: 'h-8 w-8 text-xs', lg: 'h-10 w-10 text-sm' };

/** Deterministic background color per user, so the same person is always the same color. */
const palette = [
  'bg-rose-500',
  'bg-amber-500',
  'bg-emerald-500',
  'bg-sky-500',
  'bg-violet-500',
  'bg-pink-500',
];
function colorFor(id: string) {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return palette[Math.abs(hash) % palette.length];
}

export function Avatar({
  user,
  size = 'md',
  className,
}: {
  user: Pick<UserSummaryDto, 'id' | 'name' | 'avatarUrl'>;
  size?: keyof typeof sizes;
  className?: string;
}) {
  const base = cn(
    'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white',
    sizes[size],
    className,
  );

  if (user.avatarUrl) {
    return <img src={user.avatarUrl} alt={user.name} className={cn(base, 'object-cover')} />;
  }
  return (
    <span className={cn(base, colorFor(user.id))} title={user.name} aria-label={user.name}>
      {initials(user.name)}
    </span>
  );
}
