import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { MemberDto } from '@taskflow/shared';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/form-field';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import type { BoardFilterState } from '../use-board-filters';
import { PriorityOptions } from './task-form-fields';

interface BoardFiltersProps {
  state: BoardFilterState;
  members: MemberDto[] | undefined;
  isActive: boolean;
  onChange: (key: keyof BoardFilterState, value: string) => void;
  onClear: () => void;
}

export function BoardFilters({ state, members, isActive, onChange, onClear }: BoardFiltersProps) {
  // Local input state keeps typing snappy; the URL updates after a short pause.
  const [search, setSearch] = useState(state.search);
  const debounced = useDebouncedValue(search, 300);

  // Push only when the debounced value itself changes; comparing against a ref avoids
  // re-applying a stale search right after the filters were cleared.
  const urlSearch = useRef(state.search);
  useEffect(() => {
    urlSearch.current = state.search;
  }, [state.search]);
  useEffect(() => {
    if (debounced !== urlSearch.current) onChange('search', debounced);
  }, [debounced, onChange]);

  // Sync back when cleared externally.
  useEffect(() => {
    if (!state.search) setSearch('');
  }, [state.search]);

  return (
    <div className="flex flex-wrap items-center gap-2 px-6 pb-4 lg:px-8" role="search">
      <div className="relative w-full sm:w-64">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks…"
          aria-label="Search tasks"
          className="h-9 pl-9"
        />
      </div>
      <Select
        aria-label="Filter by priority"
        value={state.priority}
        onChange={(e) => onChange('priority', e.target.value)}
        className="h-9 w-36"
      >
        <option value="">All priorities</option>
        <PriorityOptions />
      </Select>
      <Select
        aria-label="Filter by assignee"
        value={state.assignee}
        onChange={(e) => onChange('assignee', e.target.value)}
        className="h-9 w-44"
      >
        <option value="">Everyone</option>
        <option value="me">Assigned to me</option>
        {members?.map((m) => (
          <option key={m.user.id} value={m.user.id}>
            {m.user.name}
          </option>
        ))}
      </Select>
      {isActive && (
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X className="h-4 w-4" aria-hidden />
          Clear
        </Button>
      )}
    </div>
  );
}
