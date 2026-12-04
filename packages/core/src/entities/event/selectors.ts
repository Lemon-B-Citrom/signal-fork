import { flow, max, maxBy, min } from "lodash"
import type {
  ControllerEvent,
  PitchBendEvent,
  ProgramChangeEvent,
  SetTempoEvent,
} from "midifile-ts"
import { filter, upperBoundTick } from "../../helpers/array"
import {
  isControllerEvent,
  isControllerEventWithType,
  isEndOfTrackEvent,
  isNoteEvent,
  isPanEvent,
  isPitchBendEvent,
  isProgramChangeEvent,
  isRedundantEvents,
  isSetTempoEvent,
  isTimeSignatureEvent,
  isTrackNameEvent,
  isVolumeEvent,
} from "./identify"
import {
  isSignalTrackColorEvent,
  type SignalTrackColorEvent,
} from "./signalEvents"
import type { TrackEvent, TrackEventOf } from "./TrackEvent"

export const getLast = <T extends { tick: number }>(
  events: readonly T[],
): T | undefined => maxBy(events, (e) => e.tick)

export const isTickBefore =
  (tick: number) =>
  <T extends { tick: number }>(e: T) =>
    e.tick <= tick

/**
 * Finds the last event at or before `tick` matching `predicate`.
 * Expects `events` to be sorted ascending by `tick` (`TickOrderedArray`),
 * with a linear fallback when the array is descending (`events[0].tick > events[len - 1].tick`).
 */
function findLastMatchingBefore<T extends { tick: number }, U extends T>(
  events: readonly T[],
  tick: number,
  predicate: (e: T) => e is U,
): U | undefined
function findLastMatchingBefore<T extends { tick: number }>(
  events: readonly T[],
  tick: number,
  predicate: (e: T) => boolean,
): T | undefined
function findLastMatchingBefore<T extends { tick: number }>(
  events: readonly T[],
  tick: number,
  predicate: (e: T) => boolean,
): T | undefined {
  const len = events.length
  if (len === 0) {
    return undefined
  }

  if (len > 1 && events[0].tick > events[len - 1].tick) {
    let best: T | undefined
    for (let i = 0; i < len; i++) {
      const e = events[i]
      if (e.tick <= tick && predicate(e)) {
        if (best === undefined || e.tick >= best.tick) {
          best = e
        }
      }
    }
    return best
  }

  const end = upperBoundTick(events, tick)
  for (let i = end - 1; i >= 0; i--) {
    const e = events[i]
    if (predicate(e)) {
      return e
    }
  }
  return undefined
}

export const getVolume =
  (tick: number) => (events: readonly TrackEvent[]) =>
    findLastMatchingBefore(events, tick, isVolumeEvent)

export const getPan =
  (tick: number) => (events: readonly TrackEvent[]) =>
    findLastMatchingBefore(events, tick, isPanEvent)

export const getTrackNameEvent = flow(filter(isTrackNameEvent), getLast)

export const getTempoEvent =
  (tick: number) => (events: readonly TrackEvent[]) =>
    findLastMatchingBefore(events, tick, isSetTempoEvent)

export const getTimeSignatureEvent =
  (tick: number) => (events: readonly TrackEvent[]) =>
    findLastMatchingBefore(events, tick, isTimeSignatureEvent)

export const getProgramChangeEvent =
  (tick: number) => (events: readonly TrackEvent[]) =>
    findLastMatchingBefore(events, tick, isProgramChangeEvent)

export const getControllerEventWithType =
  (controllerType: number, tick: number) =>
  (events: readonly TrackEvent[]) =>
    findLastMatchingBefore(
      events,
      tick,
      isControllerEventWithType(controllerType),
    )

export const getEndOfTrackEvent = flow(filter(isEndOfTrackEvent), getLast)

export const getTempo = (tick: number) => (events: readonly TrackEvent[]) => {
  const e = getTempoEvent(tick)(events)
  if (e === undefined) {
    return undefined
  }
  return 60000000 / e.microsecondsPerBeat
}

export const getColorEvent = (
  events: readonly TrackEvent[],
): SignalTrackColorEvent | undefined => {
  return events.filter(isSignalTrackColorEvent)[0]
}

// collect events which will be retained in the synthesizer
export const getStatusEvents =
  (tick: number) => (events: readonly TrackEvent[]) => {
    const len = events.length
    if (len === 0) {
      return []
    }

    const isDescending = len > 1 && events[0].tick > events[len - 1].tick
    const end = isDescending ? len : upperBoundTick(events, tick)

    const controlByType = new Map<number, TrackEventOf<ControllerEvent>>()
    let setTempo: TrackEventOf<SetTempoEvent> | undefined
    let programChange: TrackEventOf<ProgramChangeEvent> | undefined
    let pitchBend: TrackEventOf<PitchBendEvent> | undefined

    for (let i = 0; i < end; i++) {
      const e = events[i]
      if (isDescending && e.tick > tick) {
        continue
      }
      if (isControllerEvent(e)) {
        const prev = controlByType.get(e.controllerType)
        if (!isDescending || prev === undefined || e.tick >= prev.tick) {
          controlByType.set(e.controllerType, e)
        }
      } else if (isSetTempoEvent(e)) {
        if (
          !isDescending ||
          setTempo === undefined ||
          e.tick >= setTempo.tick
        ) {
          setTempo = e
        }
      } else if (isProgramChangeEvent(e)) {
        if (
          !isDescending ||
          programChange === undefined ||
          e.tick >= programChange.tick
        ) {
          programChange = e
        }
      } else if (isPitchBendEvent(e)) {
        if (
          !isDescending ||
          pitchBend === undefined ||
          e.tick >= pitchBend.tick
        ) {
          pitchBend = e
        }
      }
    }

    const result: (
      | TrackEventOf<ControllerEvent>
      | TrackEventOf<SetTempoEvent>
      | TrackEventOf<ProgramChangeEvent>
      | TrackEventOf<PitchBendEvent>
    )[] = Array.from(controlByType.values())
    if (setTempo !== undefined) {
      result.push(setTempo)
    }
    if (programChange !== undefined) {
      result.push(programChange)
    }
    if (pitchBend !== undefined) {
      result.push(pitchBend)
    }
    return result
  }

export const getMaxTick = (events: readonly TrackEvent[]) => {
  let maxTick = 0
  // Use for loop instead of map/filter to avoid the error `Maximum call stack size exceeded`
  for (const e of events) {
    const tick = isNoteEvent(e) ? e.tick + e.duration : e.tick
    maxTick = Math.max(maxTick, tick)
  }
  return maxTick
}

export const getLastNoteEnd = (
  events: readonly TrackEvent[],
): number | null => {
  let lastNoteEnd: number | null = null
  for (const event of events) {
    if (isNoteEvent(event)) {
      const noteEnd = event.tick + event.duration
      lastNoteEnd =
        lastNoteEnd === null ? noteEnd : Math.max(lastNoteEnd, noteEnd)
    }
  }
  return lastNoteEnd
}

export const getRedundantEvents =
  <T extends TrackEvent>(
    event: Omit<T, "id"> & { subtype?: string; controllerType?: number },
  ) =>
  (events: readonly TrackEvent[]) =>
    events.filter(isRedundantEvents(event))

export const getTickSpan = (events: readonly TrackEvent[]) => {
  const minTick = min(events.map((e) => e.tick)) ?? 0
  const maxTick = max(events.map((e) => e.tick)) ?? 0
  return maxTick - minTick
}
