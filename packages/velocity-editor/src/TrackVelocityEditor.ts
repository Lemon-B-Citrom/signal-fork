import {
  type InterpolationPoint,
  isEventOverlapRange,
  isNoteEvent,
  type Range,
  type Track,
  type TrackEvent,
} from "@signal-app/core"
import type { Unsubscribe } from "@signal-app/observable"
import type { VelocityItem } from "./entities/VelocityItem"
import {
  updateVelocitiesInRange,
  updateVelocitiesInRangeWithEasing,
} from "./trackMutations/note"

// Velocity is one of control-pane's lanes (alongside the pitchBend/controller
// lanes served by @signal-app/control-editor), but it edits NoteEvent.velocity
// rather than a ValueEventType-shaped value event, so it has its own facade.
export class TrackVelocityEditor {
  constructor(private readonly track: Track) {}

  getNotesInRange = (range: Range): readonly VelocityItem[] =>
    this.track.events
      .filter(isEventOverlapRange(range))
      .filter(isNoteEvent)
      .map((e) => ({ id: e.id, tick: e.tick, velocity: e.velocity }))

  getNotesByIds = (noteIds: readonly number[]): readonly VelocityItem[] => {
    const events = this.track.getEventsByIds(noteIds) as readonly TrackEvent[]
    return events
      .filter(isNoteEvent)
      .map((e) => ({ id: e.id, tick: e.tick, velocity: e.velocity }))
  }

  // Notes whose start tick is in the half-open range, using the tick-sorted
  // event array. Unlike getNotesInRange, notes starting before the range are
  // not returned; this is the shape the velocity bars and range edits need.
  getNotesStartingInRange = (range: Range): readonly VelocityItem[] => {
    const events = this.track.events
    if (events.length === 0) {
      return []
    }

    const [start, end] = range

    // Track events are normally ascending; keep the overlap scan as a safe
    // fallback for a descending array.
    if (events[0].tick > events[events.length - 1].tick) {
      return events
        .filter(isNoteEvent)
        .filter((e) => e.tick >= start && e.tick < end)
        .map((e) => ({ id: e.id, tick: e.tick, velocity: e.velocity }))
    }

    let low = 0
    let high = events.length
    while (low < high) {
      const mid = (low + high) >> 1
      if (events[mid].tick < start) {
        low = mid + 1
      } else {
        high = mid
      }
    }

    const notes: VelocityItem[] = []
    for (let i = low; i < events.length; i++) {
      const event = events[i]
      if (event.tick >= end) {
        break
      }
      if (isNoteEvent(event)) {
        notes.push({
          id: event.id,
          tick: event.tick,
          velocity: event.velocity,
        })
      }
    }
    return notes
  }

  observeItems = (listener: () => void): Unsubscribe =>
    this.track.subscribeEventsChanged(isNoteEvent, listener)

  setVelocity = (noteIds: readonly number[], velocity: number): void => {
    this.track.updateEvents(noteIds.map((id) => ({ id, velocity })))
  }

  updateVelocityInRange = (
    noteIds: readonly number[],
    from: InterpolationPoint,
    to: InterpolationPoint,
  ): number => updateVelocitiesInRange(noteIds, from, to)(this.track)

  updateVelocityInRangeWithEasing = (
    noteIds: readonly number[],
    from: InterpolationPoint,
    to: InterpolationPoint,
    easing: (t: number) => number,
  ): number =>
    updateVelocitiesInRangeWithEasing(noteIds, from, to, easing)(this.track)
}
