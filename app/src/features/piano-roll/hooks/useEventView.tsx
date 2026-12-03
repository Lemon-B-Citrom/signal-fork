import {
  isNoteEvent,
  isProgramChangeEvent,
  lowerBoundTick,
  type NoteEvent,
  Range,
  type TrackEvent,
  type TrackEventOf,
} from "@signal-app/core"
import { atom, useAtomValue, useSetAtom } from "jotai"
import type { ProgramChangeEvent } from "midifile-ts"
import { useEffect } from "react"
import { useSong } from "../../../hooks/useSong"
import { bufferedTickRangeAtom } from "../../../hooks/useTickScroll"
import { usePianoRoll } from "./usePianoRoll"

// create shared cache for events in the piano roll
export function EventViewProvider({ children }: { children: React.ReactNode }) {
  const { selectedTrackId } = usePianoRoll()
  const setEvents = useSetAtom(eventsAtom)
  const song = useSong()
  const track = song.getTrack(selectedTrackId)

  useEffect(() => {
    const update = () => setEvents([...(track?.events ?? [])])
    update()
    return track?.onEventsChanged.subscribe(update) ?? (() => {})
  }, [track, setEvents])

  return children
}

export function useProgramChangeEvents() {
  return useAtomValue(programChangeEventsAtom)
}

export function useNoteEvents() {
  return useAtomValue(noteEventsAtom)
}

// atom
const eventsAtom = atom<readonly TrackEvent[]>([])
const categorizedEventsAtom = atom((get) => {
  const events = get(eventsAtom)
  const notes: NoteEvent[] = []
  const programChanges: TrackEventOf<ProgramChangeEvent>[] = []
  let maxNoteDuration = 0

  for (const e of events) {
    if (isNoteEvent(e)) {
      notes.push(e)
      if (e.duration > maxNoteDuration) {
        maxNoteDuration = e.duration
      }
    } else if (isProgramChangeEvent(e)) {
      programChanges.push(e)
    }
  }

  return { notes, maxNoteDuration, programChanges }
})
const programChangeEventsAtom = atom((get) => {
  const { programChanges } = get(categorizedEventsAtom)
  const range = get(bufferedTickRangeAtom)
  if (range[0] >= range[1]) {
    return []
  }
  const start = lowerBoundTick(programChanges, range[0])
  const end = lowerBoundTick(programChanges, range[1], start)
  return programChanges.slice(start, end)
})
const noteEventsAtom = atom((get) => {
  const { notes, maxNoteDuration } = get(categorizedEventsAtom)
  const range = get(bufferedTickRangeAtom)
  if (range[0] >= range[1]) {
    return []
  }
  const start = lowerBoundTick(notes, range[0] - maxNoteDuration)
  const end = lowerBoundTick(notes, range[1], start)
  const result: NoteEvent[] = []
  for (let i = start; i < end; i++) {
    const e = notes[i]
    if (Range.intersects(range, Range.fromLength(e.tick, e.duration))) {
      result.push(e)
    }
  }
  return result
})
