import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { TASK_PRIORITIES, type TaskPriority } from '@taskflow/shared';
import { useAuthStore } from '@/stores/auth.store';
import type { TaskFilters } from './api';

export interface BoardFilterState {
  search: string;
  priority: TaskPriority | '';
  /** '' = everyone, 'me' = current user, otherwise a user id. */
  assignee: string;
}

const isPriority = (v: string | null): v is TaskPriority =>
  v !== null && (TASK_PRIORITIES as readonly string[]).includes(v);

/**
 * Board filters stored in the URL (?q=&priority=&assignee=), so a filtered view
 * can be bookmarked or shared and survives a reload.
 */
export function useBoardFilters() {
  const [params, setParams] = useSearchParams();
  const userId = useAuthStore((s) => s.user?.id);

  const state: BoardFilterState = {
    search: params.get('q') ?? '',
    priority: isPriority(params.get('priority')) ? (params.get('priority') as TaskPriority) : '',
    assignee: params.get('assignee') ?? '',
  };

  const setFilter = useCallback(
    (key: keyof BoardFilterState, value: string) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const param = key === 'search' ? 'q' : key;
          if (value) next.set(param, value);
          else next.delete(param);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const clear = useCallback(
    () =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          ['q', 'priority', 'assignee'].forEach((k) => next.delete(k));
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const isActive = Boolean(state.search || state.priority || state.assignee);

  return { state, setFilter, clear, isActive, userId };
}

/** Converts UI filter state into API query params. */
export function useApiFilters(state: BoardFilterState, userId?: string): TaskFilters {
  return useMemo(() => {
    const filters: TaskFilters = {};
    if (state.search.trim()) filters.search = state.search.trim();
    if (state.priority) filters.priority = state.priority;
    if (state.assignee) filters.assigneeId = state.assignee === 'me' ? userId : state.assignee;
    return filters;
  }, [state.search, state.priority, state.assignee, userId]);
}
