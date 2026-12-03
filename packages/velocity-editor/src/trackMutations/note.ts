import {
  type InterpolationPoint,
  isNoteEvent,
  type NoteEvent,
  type TrackEventStore,
} from "@signal-app/core"
import { updateVelocitiesWithEasing } from "../entities/note"

// update velocities of notes in the specified range using the given easing
export const updateVelocitiesInRangeWithEasing =
  (
    selectedNoteIds: readonly number[], // if empty, apply to all notes
    from: InterpolationPoint,
    to: InterpolationPoint,
    easing: (t: number) => number,
  ) =>
  (events: TrackEventStore): number => {
    const notes = (
      selectedNoteIds.length > 0
        ? events.getEventsByIds(selectedNoteIds)
        : events.getEvents()
    ).filter(isNoteEvent)

    const updatedNotes = updateVelocitiesWithEasing<NoteEvent>(
      from,
      to,
      easing,
    )(notes)

    events.updateEvents(updatedNotes)
    return updatedNotes.length
  }

// update velocities of notes in the specified range using linear interpolation
export const updateVelocitiesInRange = (
  selectedNoteIds: readonly number[],
  from: InterpolationPoint,
  to: InterpolationPoint,
) => updateVelocitiesInRangeWithEasing(selectedNoteIds, from, to, (t) => t)
