import { lowerBoundTick } from "../../helpers/array"
import { isNoteEvent } from "../event/identify"
import type { NoteEvent, TrackEvent } from "../event/TrackEvent"
import { Range } from "../geometry/Range"
import type { TrackEventStore } from "./TrackEventStore"

function computeMaxNoteDuration(events: readonly TrackEvent[]): number {
  let maxDuration = 0
  for (let i = 0; i < events.length; i++) {
    const e = events[i]
    if (isNoteEvent(e) && e.duration > maxDuration) {
      maxDuration = e.duration
    }
  }
  return maxDuration
}

export function getNotesInRange(
  track: TrackEventStore,
  tickRange: Range,
): NoteEvent[] {
  if (tickRange[0] >= tickRange[1]) {
    return []
  }
  const events = track.getEvents()
  if (events.length === 0) {
    return []
  }

  const isDescending =
    events.length > 1 && events[0].tick > events[events.length - 1].tick
  const maxDuration = track.getMaxNoteDuration
    ? track.getMaxNoteDuration()
    : computeMaxNoteDuration(events)
  const startIdx = isDescending
    ? 0
    : lowerBoundTick(events, tickRange[0] - maxDuration)
  const endIdx = isDescending
    ? events.length
    : lowerBoundTick(events, tickRange[1], startIdx)

  const result: NoteEvent[] = []
  for (let i = startIdx; i < endIdx; i++) {
    const e = events[i]
    if (
      isNoteEvent(e) &&
      Range.intersects(tickRange, Range.fromLength(e.tick, e.duration))
    ) {
      result.push(e)
    }
  }
  return result
}
