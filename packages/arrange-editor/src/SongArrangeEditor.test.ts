import { Range, Song, Track } from "@signal-app/core"
import { describe, expect, it, vi } from "vitest"
import { SongArrangeEditor } from "./SongArrangeEditor"
import { addNoteToTrack, createSongArrangeEditor } from "./testUtils"

describe("SongArrangeEditor", () => {
  it("observeItems notifies when a track's events change", () => {
    const { editor, tracks } = createSongArrangeEditor(1)
    const listener = vi.fn()
    const unsubscribe = editor.observeItems(listener)

    addNoteToTrack(tracks[0], { tick: 10 })
    expect(listener).toHaveBeenCalledTimes(1)

    unsubscribe()
    addNoteToTrack(tracks[0], { tick: 20 })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it("observeItems notifies on track list changes and follows newly added tracks", () => {
    const song = new Song()
    song.addTrack(new Track())
    const editor = new SongArrangeEditor(song)

    const listener = vi.fn()
    editor.observeItems(listener)

    const newTrack = new Track()
    song.addTrack(newTrack)
    expect(listener).toHaveBeenCalledTimes(1)

    addNoteToTrack(newTrack, { tick: 10 })
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it("getArrangeNotesInRange returns only notes overlapping the tick range", () => {
    const { editor, tracks } = createSongArrangeEditor(2)
    const n1 = addNoteToTrack(tracks[0], { tick: 0, duration: 50 }) // ends before range
    const n2 = addNoteToTrack(tracks[0], { tick: 80, duration: 50 }) // overlaps start
    const n3 = addNoteToTrack(tracks[0], { tick: 150, duration: 40 }) // inside range
    const n4 = addNoteToTrack(tracks[1], { tick: 250, duration: 20 }) // starts at/after end
    const n5 = addNoteToTrack(tracks[1], { tick: 120, duration: 60 }) // inside range on track 1

    const inRange = editor.getArrangeNotesInRange(Range.create(100, 250))
    expect(inRange.map((n) => n.id)).toEqual([n2.id, n3.id, n5.id])
    expect(inRange.map((n) => n.id)).not.toContain(n1.id)
    expect(inRange.map((n) => n.id)).not.toContain(n4.id)

    expect(editor.getArrangeNotesInRange(Range.create(200, 200))).toEqual([])
  })
})
