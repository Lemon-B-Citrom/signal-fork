import { type NoteEvent, Track } from "@signal-app/core"
import { describe, expect, it, vi } from "vitest"
import { createVelocityEditor } from "./createVelocityEditor"

const newTrack = () => {
  const track = new Track()
  // A fresh Track defaults to being the channel-less conductor track,
  // which Track.addEvents silently drops "channel"-type events (including
  // notes) on.
  track.channel = 0
  return track
}

const newNote = (tick: number, velocity: number): Omit<NoteEvent, "id"> => ({
  type: "channel",
  subtype: "note",
  tick,
  duration: 10,
  noteNumber: 60,
  velocity,
})

describe("createVelocityEditor", () => {
  it("getNotesInRange returns notes overlapping the range", () => {
    const track = newTrack()
    track.addEvents<NoteEvent>([
      {
        type: "channel",
        subtype: "note",
        tick: 10,
        duration: 10,
        noteNumber: 60,
        velocity: 80,
      },
      {
        type: "channel",
        subtype: "note",
        tick: 100,
        duration: 10,
        noteNumber: 62,
        velocity: 90,
      },
    ])

    const editor = createVelocityEditor(track)

    expect(editor.getNotesInRange([0, 50])).toMatchObject([
      { tick: 10, velocity: 80 },
    ])
  })

  it("getNotesStartingInRange excludes notes that start before the range", () => {
    const track = newTrack()
    track.addEvents<NoteEvent>([
      { ...newNote(90, 80), duration: 20 },
      newNote(100, 80),
    ])

    const editor = createVelocityEditor(track)

    expect(editor.getNotesInRange([100, 200])).toMatchObject([
      { tick: 90 },
      { tick: 100 },
    ])
    expect(editor.getNotesStartingInRange([100, 200])).toMatchObject([
      { tick: 100 },
    ])
    expect(editor.getNotesStartingInRange([0, 100])).toHaveLength(1)
  })

  it("getNotesByIds returns only requested notes", () => {
    const track = newTrack()
    const [first] = track.addEvents<NoteEvent>([
      newNote(0, 64),
      newNote(100, 64),
    ])

    const editor = createVelocityEditor(track)

    expect(editor.getNotesByIds([first.id])).toMatchObject([
      { id: first.id, tick: 0, velocity: 64 },
    ])
    expect(editor.getNotesByIds([999])).toEqual([])
  })

  it("observeItems notifies when a note changes", () => {
    const track = newTrack()
    const editor = createVelocityEditor(track)

    const listener = vi.fn()
    editor.observeItems(listener)

    track.addEvents<NoteEvent>([
      {
        type: "channel",
        subtype: "note",
        tick: 10,
        duration: 10,
        noteNumber: 60,
        velocity: 80,
      },
    ])

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it("setVelocity sets the same velocity on every given note", () => {
    const track = newTrack()
    const [first, second] = track.addEvents<NoteEvent>([
      {
        type: "channel",
        subtype: "note",
        tick: 10,
        duration: 10,
        noteNumber: 60,
        velocity: 80,
      },
      {
        type: "channel",
        subtype: "note",
        tick: 20,
        duration: 10,
        noteNumber: 62,
        velocity: 90,
      },
    ])

    const editor = createVelocityEditor(track)
    editor.setVelocity([first.id, second.id], 42)

    expect(editor.getNotesInRange([0, 100])).toMatchObject([
      { velocity: 42 },
      { velocity: 42 },
    ])
  })

  it("updateVelocityInRange interpolates velocity across the tick range", () => {
    const track = newTrack()
    const [note] = track.addEvents<NoteEvent>([newNote(50, 1)])

    const editor = createVelocityEditor(track)
    const count = editor.updateVelocityInRange(
      [note.id],
      { tick: 0, value: 10 },
      { tick: 100, value: 110 },
    )

    expect(count).toBe(1)
    expect(editor.getNotesInRange([0, 100])).toMatchObject([{ velocity: 60 }])
  })

  it("updateVelocityInRangeWithEasing applies the supplied easing", () => {
    const track = newTrack()
    track.addEvents<NoteEvent>([newNote(50, 1), newNote(100, 1)])

    const editor = createVelocityEditor(track)
    const count = editor.updateVelocityInRangeWithEasing(
      [],
      { tick: 0, value: 20 },
      { tick: 100, value: 100 },
      (t) => t * t,
    )

    expect(count).toBe(2)
    expect(editor.getNotesInRange([0, 200])).toMatchObject([
      { tick: 50, velocity: 40 },
      { tick: 100, velocity: 100 },
    ])
  })

  it("updateVelocityInRange supports reversed tick ranges", () => {
    const track = newTrack()
    track.addEvents<NoteEvent>([
      newNote(0, 10),
      newNote(50, 10),
      newNote(100, 10),
    ])

    const editor = createVelocityEditor(track)
    const count = editor.updateVelocityInRange(
      [],
      { tick: 100, value: 100 },
      { tick: 0, value: 20 },
    )

    expect(count).toBe(3)
    expect(editor.getNotesInRange([0, 200])).toMatchObject([
      { tick: 0, velocity: 20 },
      { tick: 50, velocity: 60 },
      { tick: 100, velocity: 100 },
    ])
  })

  it("updateVelocityInRange returns zero when the values already match", () => {
    const track = newTrack()
    track.addEvents<NoteEvent>([newNote(0, 20), newNote(100, 100)])

    const editor = createVelocityEditor(track)
    const count = editor.updateVelocityInRange(
      [],
      { tick: 0, value: 20 },
      { tick: 100, value: 100 },
    )

    expect(count).toBe(0)
  })

  it("updateVelocityInRange handles a same-tick range", () => {
    const track = newTrack()
    const [note] = track.addEvents<NoteEvent>([
      newNote(50, 10),
      newNote(60, 10),
    ])

    const editor = createVelocityEditor(track)
    const count = editor.updateVelocityInRange(
      [note.id],
      { tick: 50, value: 64 },
      { tick: 50, value: 64 },
    )

    expect(count).toBe(1)
    expect(editor.getNotesInRange([0, 100])).toMatchObject([
      { tick: 50, velocity: 64 },
      { tick: 60, velocity: 10 },
    ])
  })

  it("updateVelocityInRange only changes selected notes", () => {
    const track = newTrack()
    const [selected] = track.addEvents<NoteEvent>([
      newNote(20, 10),
      newNote(80, 10),
    ])

    const editor = createVelocityEditor(track)
    const count = editor.updateVelocityInRange(
      [selected.id],
      { tick: 0, value: 100 },
      { tick: 100, value: 100 },
    )

    expect(count).toBe(1)
    expect(editor.getNotesInRange([0, 100])).toMatchObject([
      { tick: 20, velocity: 100 },
      { tick: 80, velocity: 10 },
    ])
  })

  it("updateVelocityInRange applies to all notes when the selection is empty", () => {
    const track = newTrack()
    track.addEvents<NoteEvent>([newNote(20, 10), newNote(80, 10)])

    const editor = createVelocityEditor(track)
    const count = editor.updateVelocityInRange(
      [],
      { tick: 0, value: 100 },
      { tick: 100, value: 100 },
    )

    expect(count).toBe(2)
    expect(editor.getNotesInRange([0, 100])).toMatchObject([
      { tick: 20, velocity: 100 },
      { tick: 80, velocity: 100 },
    ])
  })

  it("updateVelocityInRange clamps values to 1..127", () => {
    const track = newTrack()
    track.addEvents<NoteEvent>([newNote(0, 64), newNote(100, 64)])

    const editor = createVelocityEditor(track)

    editor.updateVelocityInRange(
      [],
      { tick: 0, value: 0 },
      { tick: 100, value: 0 },
    )
    expect(editor.getNotesInRange([0, 200])).toMatchObject([
      { velocity: 1 },
      { velocity: 1 },
    ])

    editor.updateVelocityInRange(
      [],
      { tick: 0, value: 200 },
      { tick: 100, value: 200 },
    )
    expect(editor.getNotesInRange([0, 200])).toMatchObject([
      { velocity: 127 },
      { velocity: 127 },
    ])
  })
})
