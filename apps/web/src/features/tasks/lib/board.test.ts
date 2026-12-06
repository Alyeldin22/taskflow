import { describe, expect, it } from 'vitest';
import type { TaskDto } from '@taskflow/shared';
import { dropPosition, endOfColumn, groupByStatus, positionBetween } from './board';

const task = (id: string, status: TaskDto['status'], position: number) =>
  ({ id, status, position }) as TaskDto;

describe('positionBetween', () => {
  it('starts an empty column at the step', () => {
    expect(positionBetween()).toBe(1024);
  });
  it('appends after the last card', () => {
    expect(positionBetween(2048)).toBe(3072);
  });
  it('prepends before the first card', () => {
    expect(positionBetween(undefined, 1024)).toBe(512);
  });
  it('lands strictly between two neighbours', () => {
    const p = positionBetween(1024, 2048);
    expect(p).toBeGreaterThan(1024);
    expect(p).toBeLessThan(2048);
  });
});

describe('groupByStatus', () => {
  it('creates every column and sorts by position', () => {
    const cols = groupByStatus([
      task('b', 'TODO', 2000),
      task('a', 'TODO', 1000),
      task('c', 'DONE', 5),
    ]);
    expect(cols.TODO.map((t) => t.id)).toEqual(['a', 'b']);
    expect(cols.DONE).toHaveLength(1);
    expect(cols.IN_PROGRESS).toEqual([]);
    expect(cols.IN_REVIEW).toEqual([]);
  });
});

describe('dropPosition', () => {
  const column = [task('a', 'TODO', 1000), task('b', 'TODO', 2000), task('c', 'TODO', 3000)];

  it('moves a card to the top', () => {
    expect(dropPosition(column, 'c', 0)).toBe(500);
  });

  it('moves a card between others, ignoring itself', () => {
    // Without "a" the column is [b, c]; index 1 sits between b and c.
    expect(dropPosition(column, 'a', 1)).toBe(2500);
  });

  it('appends at the end for large indexes', () => {
    expect(dropPosition(column, 'x', 99)).toBe(3000 + 1024);
  });

  it('endOfColumn excludes the moving task', () => {
    expect(endOfColumn(column, 'c')).toBe(2000 + 1024);
  });
});
