import {
  getNotesInRange,
  isNoteEvent,
  type NoteEvent,
  type Range,
  type TrackEventStore,
  type TrackId,
} from "@signal-app/core"

export type ArrangeNoteContent = {
  readonly tick: number
  readonly duration: number
  readonly noteNumber: number
  readonly velocity: number
}

export type ArrangeNote = ArrangeNoteContent & {
  readonly id: number
  readonly event: NoteEvent
  readonly trackId: TrackId
  readonly trackIndex: number
}

const toArrangeNote = (
  event: NoteEvent,
  trackId: TrackId,
  trackIndex: number,
): ArrangeNote => ({
  id: event.id,
  tick: event.tick,
  duration: event.duration,
  noteNumber: event.noteNumber,
  velocity: event.velocity,
  event,
  trackId,
  trackIndex,
})

export const getArrangeNotesInTrack =
  (trackId: TrackId, trackIndex: number) =>
  (track: TrackEventStore): readonly ArrangeNote[] =>
    track
      .getEvents()
      .filter(isNoteEvent)
      .map((event) => toArrangeNote(event, trackId, trackIndex))

export const getArrangeNotesInTrackInRange =
  (trackId: TrackId, trackIndex: number, tickRange: Range) =>
  (track: TrackEventStore): readonly ArrangeNote[] =>
    getNotesInRange(track, tickRange).map((event) =>
      toArrangeNote(event, trackId, trackIndex),
    )
