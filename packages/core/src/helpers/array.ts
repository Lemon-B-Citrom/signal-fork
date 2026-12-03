export function isNotNull<T>(a: T | null): a is T {
  return a !== null
}

export function isNotUndefined<T>(a: T | undefined): a is T {
  return a !== undefined
}

export function isNotNullOrUndefined<T>(a: T | null | undefined): a is T {
  return a !== null && a !== undefined
}

export const closedRange = (start: number, end: number, step: number) => {
  const result = []
  for (let i = start; i <= end; i += step) {
    result.push(i)
  }
  return result
}

export const map =
  <T, U>(fn: (item: T) => U) =>
  (array: readonly T[]): readonly U[] =>
    array.map(fn)

export function filter<T, U extends T>(
  fn: (item: T) => item is U,
): (array: readonly T[]) => readonly U[]
export function filter<T>(
  fn: (item: T) => boolean,
): (array: readonly T[]) => readonly T[]
export function filter<T>(fn: (item: T) => boolean) {
  return (array: readonly T[]): readonly T[] => array.filter(fn)
}

export function some<T>(fn: (item: T) => boolean) {
  return (array: readonly T[]): boolean => array.some(fn)
}

/**
 * Returns the first index `i >= startIndex` where `events[i].tick >= targetTick`
 * (or `events.length` if all elements have `tick < targetTick`).
 * Assumes `events` is sorted ascending by `tick`.
 */
export function lowerBoundTick<T extends { tick: number }>(
  events: readonly T[],
  targetTick: number,
  startIndex = 0,
): number {
  let low = startIndex
  let high = events.length
  while (low < high) {
    const mid = (low + high) >>> 1
    if (events[mid].tick < targetTick) {
      low = mid + 1
    } else {
      high = mid
    }
  }
  return low
}

/**
 * Returns the first index `i >= startIndex` where `events[i].tick > targetTick`
 * (or `events.length` if all elements have `tick <= targetTick`).
 * Assumes `events` is sorted ascending by `tick`.
 */
export function upperBoundTick<T extends { tick: number }>(
  events: readonly T[],
  targetTick: number,
  startIndex = 0,
): number {
  let low = startIndex
  let high = events.length
  while (low < high) {
    const mid = (low + high) >>> 1
    if (events[mid].tick <= targetTick) {
      low = mid + 1
    } else {
      high = mid
    }
  }
  return low
}
