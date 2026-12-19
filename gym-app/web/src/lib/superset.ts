/**
 * Supersets: neighbouring exercises with the same `supersetGroup` are done back to back,
 * one set of each, and the rest timer runs only after the last exercise of the group.
 * Groups are always contiguous runs of 2+ exercises; `normalizeSupersets` restores that
 * after any change (move, remove, link, unlink) and renumbers the groups 1, 2, 3…
 */
export interface Groupable {
  supersetGroup: number | null;
}

export function normalizeSupersets<T extends Groupable>(list: T[]): T[] {
  const out = list.map((e) => ({ ...e }));
  // split non-adjacent members into separate runs, then drop runs of one
  let next = 1;
  let i = 0;
  while (i < out.length) {
    const g = out[i].supersetGroup;
    if (g === null) {
      i++;
      continue;
    }
    let j = i + 1;
    while (j < out.length && out[j].supersetGroup === g) j++;
    const id = j - i > 1 ? next++ : null;
    for (let k = i; k < j; k++) out[k].supersetGroup = id;
    i = j;
  }
  return out;
}

/** Joins the exercise at `i` with the one after it (extending either one's superset). */
export function linkWithNext<T extends Groupable>(list: T[], i: number): T[] {
  if (i < 0 || i >= list.length - 1) return list;
  const out = list.map((e) => ({ ...e }));
  const a = out[i].supersetGroup;
  const b = out[i + 1].supersetGroup;
  const g = a ?? b ?? Math.max(0, ...out.map((e) => e.supersetGroup ?? 0)) + 1;
  // merging two groups: the whole following group joins this one
  if (b !== null && b !== g) out.forEach((e) => { if (e.supersetGroup === b) e.supersetGroup = g; });
  out[i].supersetGroup = g;
  out[i + 1].supersetGroup = g;
  return normalizeSupersets(out);
}

/** Takes the exercise at `i` out of its superset (a group left with one exercise dissolves). */
export function unlink<T extends Groupable>(list: T[], i: number): T[] {
  const out = list.map((e) => ({ ...e }));
  const g = out[i]?.supersetGroup;
  if (g === null || g === undefined) return list;
  // the exercises before and after it become separate runs
  const after = Math.max(0, ...out.map((e) => e.supersetGroup ?? 0)) + 1;
  out[i].supersetGroup = null;
  for (let k = i + 1; k < out.length && out[k].supersetGroup === g; k++) out[k].supersetGroup = after;
  return normalizeSupersets(out);
}

/** Position of the exercise at `i` inside its superset: null when it is not in one. */
export function supersetInfo(list: Groupable[], i: number): null | { first: boolean; last: boolean; index: number; size: number; group: number } {
  const g = list[i]?.supersetGroup;
  if (g === null || g === undefined) return null;
  let start = i;
  while (start > 0 && list[start - 1].supersetGroup === g) start--;
  let end = i;
  while (end < list.length - 1 && list[end + 1].supersetGroup === g) end++;
  if (end === start) return null;
  return { first: i === start, last: i === end, index: i - start, size: end - start + 1, group: g };
}

/** Key of the exercise to move on to once `key` has every set ticked: the nearest one below with sets left to do. */
export function nextAfterFinished(list: { key: string; sets: { completed: boolean }[] }[], key: string): string | null {
  const i = list.findIndex((e) => e.key === key);
  if (i < 0 || !list[i].sets.every((s) => s.completed)) return null;
  return list.slice(i + 1).find((e) => e.sets.some((s) => !s.completed))?.key ?? null;
}

/** Accent colours for superset bars (cycled by group number). */
const COLORS = ['#F98924', '#4EA8DE', '#9B7BEA', '#3DBE8B', '#E85D75'];
export const supersetColor = (group: number) => COLORS[(group - 1) % COLORS.length];
