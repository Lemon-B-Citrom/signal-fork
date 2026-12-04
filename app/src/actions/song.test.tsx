import {
  emptySong,
  type NoteEvent,
  type Song,
  type TrackEventOf,
} from "@signal-app/core"
import { act, renderHook } from "@testing-library/react"
import type { ControllerEvent } from "midifile-ts"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { useTrimMidiEvents } from "./song"

const mocks = vi.hoisted(() => ({
  song: null as Song | null,
  pushHistory: vi.fn(),
  showDialog: vi.fn(),
  midiRecorder: { isRecording: false },
}))

vi.mock("../hooks/useSong", () => ({
  useSong: () => ({ getSong: () => mocks.song }),
}))
vi.mock("../hooks/useHistory", () => ({
  useHistory: () => ({ pushHistory: mocks.pushHistory }),
}))
vi.mock("../hooks/useStores", () => ({
  useStores: () => ({ midiRecorder: mocks.midiRecorder }),
}))
vi.mock("dialog-hooks", async (importOriginal) => {
  const actual = await importOriginal<typeof import("dialog-hooks")>()
  return {
    ...actual,
    useDialog: () => ({ show: mocks.showDialog }),
  }
})
vi.mock("../localize/useLocalization", () => ({
  useLocalization: () => ({
    ok: "OK",
    confirm: "Confirm",
    cancel: "Cancel",
    "trim-midi-events": "Trim MIDI Events",
    "trim-midi-events-no-events": "There are no out-of-bounds events to trim",
    "trim-midi-events-starting-measure": "Starting measure:",
    "trim-midi-events-event-count": "Number of events:",
  }),
}))

const addNote = (song: Song, tick: number, duration: number) => {
  song.tracks[1].addEvent<NoteEvent>({
    type: "channel",
    subtype: "note",
    tick,
    duration,
    velocity: 100,
    noteNumber: 60,
  })
}

const addController = (song: Song, tick: number) => {
  song.tracks[1].addEvent<TrackEventOf<ControllerEvent>>({
    type: "channel",
    subtype: "controller",
    tick,
    controllerType: 7,
    value: 100,
  })
}

const hasEventAt = (song: Song, tick: number) =>
  song.tracks[1].events.some((event) => event.tick === tick)

describe("useTrimMidiEvents", () => {
  beforeEach(() => {
    mocks.song = null
    mocks.pushHistory.mockReset()
    mocks.showDialog.mockReset()
    mocks.midiRecorder.isRecording = false
  })

  it("shows a no-events dialog when there is nothing to trim", async () => {
    const song = emptySong()
    addNote(song, 100, 100)
    mocks.song = song
    mocks.showDialog.mockResolvedValue("ok")

    const { result } = renderHook(() => useTrimMidiEvents())
    await act(async () => {
      await result.current()
    })

    expect(mocks.showDialog).toHaveBeenCalledTimes(1)
    const options = mocks.showDialog.mock.calls[0][0]
    expect(options.title).toBe("Trim MIDI Events")
    expect(options.message).toBe("There are no out-of-bounds events to trim")
    expect(options.actions).toEqual([{ title: "OK", key: "ok" }])
    expect(mocks.pushHistory).not.toHaveBeenCalled()
    expect(hasEventAt(song, 100)).toBe(true)
  })

  it("shows the preview and trims on confirm", async () => {
    const song = emptySong()
    addNote(song, 100, 100) // ends at 200
    addController(song, 1920)
    addController(song, 2000)
    mocks.song = song
    mocks.showDialog.mockResolvedValue("confirm")
    // History must be pushed before the trailing events are removed.
    mocks.pushHistory.mockImplementation(() => {
      expect(hasEventAt(song, 1920)).toBe(true)
    })

    const { result } = renderHook(() => useTrimMidiEvents())
    await act(async () => {
      await result.current()
    })

    expect(mocks.showDialog).toHaveBeenCalledTimes(1)
    const options = mocks.showDialog.mock.calls[0][0]
    expect(options.title).toBe("Trim MIDI Events")
    expect(options.actions).toEqual([
      { title: "Confirm", key: "confirm" },
      { title: "Cancel", key: "cancel" },
    ])
    expect(options.message).toBe("Starting measure: 2\nNumber of events: 2")
    expect(mocks.pushHistory).toHaveBeenCalledTimes(1)
    expect(hasEventAt(song, 1920)).toBe(false)
    expect(hasEventAt(song, 2000)).toBe(false)
    expect(song.trimPreview).toBeNull()
  })

  it("does not trim when the song changes while the dialog is open", async () => {
    const song = emptySong()
    addNote(song, 100, 100)
    addController(song, 1920)
    mocks.song = song

    const anotherSong = emptySong()
    addNote(anotherSong, 100, 100)
    addController(anotherSong, 1920)

    mocks.showDialog.mockImplementation(async () => {
      mocks.song = anotherSong
      return "confirm"
    })

    const { result } = renderHook(() => useTrimMidiEvents())
    await act(async () => {
      await result.current()
    })

    expect(mocks.pushHistory).not.toHaveBeenCalled()
    expect(hasEventAt(song, 1920)).toBe(true)
    expect(hasEventAt(anotherSong, 1920)).toBe(true)
  })

  it("does not trim when the dialog is canceled", async () => {
    const song = emptySong()
    addNote(song, 100, 100)
    addController(song, 1920)
    mocks.song = song
    mocks.showDialog.mockResolvedValue("cancel")

    const { result } = renderHook(() => useTrimMidiEvents())
    await act(async () => {
      await result.current()
    })

    expect(mocks.pushHistory).not.toHaveBeenCalled()
    expect(hasEventAt(song, 1920)).toBe(true)
  })

  it("does nothing while MIDI recording is in progress", async () => {
    const song = emptySong()
    addNote(song, 100, 100)
    addController(song, 300)
    mocks.song = song
    mocks.midiRecorder.isRecording = true

    const { result } = renderHook(() => useTrimMidiEvents())
    await act(async () => {
      await result.current()
    })

    expect(mocks.showDialog).not.toHaveBeenCalled()
    expect(mocks.pushHistory).not.toHaveBeenCalled()
    expect(hasEventAt(song, 300)).toBe(true)
  })
})
