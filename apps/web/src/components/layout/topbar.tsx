import { LogOut } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { useLogout } from '@/features/auth/hooks';
import { useAuthStore } from '@/stores/auth.store';

export function Topbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();

  return (
    <header className="flex h-16 shrink-0 items-center justify-end gap-3 border-b border-slate-200 bg-white px-6">
      {user && (
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-900">{user.name}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
          <Avatar user={user} />
        </div>
      )}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => logout.mutate()}
        loading={logout.isPending}
        aria-label="Sign out"
        title="Sign out"
      >
        {!logout.isPending && <LogOut className="h-4 w-4" />}
      </Button>
    </header>
  );
}
