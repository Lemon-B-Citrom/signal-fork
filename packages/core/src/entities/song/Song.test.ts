import * as fs from "fs"
import type { ControllerEvent, SetTempoEvent } from "midifile-ts"
import * as path from "path"
import { describe, expect, it, vi } from "vitest"
import { songFromMidi, songToMidi, timeSignatureMidiEvent } from "../../midi"
import { toTrackEvents } from "../../midi/toTrackEvents"
import {
  getPan,
  getProgramChangeEvent,
  getTempo,
  getVolume,
} from "../event/selectors"
import type { NoteEvent, TrackEventOf } from "../event/TrackEvent"
import { emptyTrack, type Track } from "../track"
import { Song } from "./Song"
import { emptySong } from "./SongFactory"

const addedTicks = (track: Track) =>
  track.events.map((event) => event.tick).filter((tick) => tick > 0)

describe("Song", () => {
  const song = songFromMidi(
    new DataView(
      fs.readFileSync(path.join(__dirname, "../../../testdata/tracks.mid"))
        .buffer,
    ),
  )

  it("fromMidi", () => {
    expect(song).not.toBeNull()
    const { tracks } = song
    expect(tracks.length).toBe(18)

    expect(tracks[0].isConductorTrack).toBeTruthy()
    expect(!tracks[1].isConductorTrack).toBeTruthy()
    expect(tracks[1].channel).toBe(0)
    expect(tracks[2].channel).toBe(0)
    expect(tracks[3].channel).toBe(1)
    expect(tracks[17].channel).toBe(15)

    expect(getTempo(240)(tracks[0].events)).toBe(128)
    expect(getVolume(193)(tracks[2].events)?.value).toBe(100)
    expect(getPan(192)(tracks[2].events)?.value).toBe(1)
    expect(getProgramChangeEvent(189)(tracks[2].events)?.value).toBe(29)
  })

  it("should be serializable", () => {
    const song = emptySong()
    song.filepath = "abc"
    const x = song.serialize()
    const s = Song.deserialize(x)
    expect(s.filepath).toBe("abc")
    expect(s.tracks.length).toBe(song.tracks.length)
  })

  it("should deserialize from its own serialized POJO", () => {
    const song = emptySong()
    song.filepath = "abc"
    song.name = "test"

    const restored = Song.deserialize(song.serialize())

    expect(restored.serialize()).toStrictEqual(song.serialize())
  })

  it("should serialize to a POJO", () => {
    const song = emptySong()
    song.filepath = "abc"
    song.name = "test"

    const serialized = song.serialize()

    expect(serialized).toMatchObject({
      tracks: song.tracks.map((track) => track.serialize()),
      name: "test",
      filepath: "abc",
      timebase: song.timebase,
      isSaved: song.isSaved,
    })
    expect(serialized.lastTrackId).toBeGreaterThanOrEqual(song.tracks.length)
  })

  it("should use Track.serialize when serializing song", () => {
    const song = emptySong()
    const spy = vi.spyOn(song.tracks[0], "serialize")

    song.serialize()

    expect(spy).toHaveBeenCalled()
  })

  it("should assign id to track", () => {
    const song = emptySong()
    song.addTrack(emptyTrack(0))
    song.addTrack(emptyTrack(2))
    song.addTrack(emptyTrack(4))
    expect(song.tracks[0].id).toBe(0)
    expect(song.tracks[1].id).toBe(1)
    expect(song.tracks[2].id).toBe(2)
    song.removeTrack(song.tracks[1].id)
    song.addTrack(emptyTrack(8))
    expect(song.tracks[2].id).toBe(3)
  })

  it("addNewTrack and insertNewTrack add empty tracks", () => {
    const song = emptySong()
    const count = song.tracks.length

    song.addNewTrack()
    song.insertNewTrack(1)

    expect(song.tracks.length).toBe(count + 2)
    expect(song.tracks[1].isConductorTrack).toBe(false)
  })

  it("duplicateTrack inserts a copy after the track", () => {
    const song = emptySong()
    const source = song.tracks[1]

    song.duplicateTrack(source.id)

    expect(song.tracks[2].id).not.toBe(source.id)
    expect(song.tracks[2].events.length).toBe(source.events.length)
  })

  it("moveTrack moves a track to the position of another", () => {
    const song = emptySong()
    song.addNewTrack()
    const [, first, second] = song.tracks

    song.moveTrack(second.id, first.id)

    expect(song.tracks[1]).toBe(second)
    expect(song.tracks[2]).toBe(first)
  })

  it("should restore measures when opening midi", () => {
    const song = emptySong()
    song.timebase = 960
    song.conductorTrack?.addEvents(
      toTrackEvents([timeSignatureMidiEvent(3840, 3, 4)]),
    )

    const reopenedSong = songFromMidi(songToMidi(song))

    expect(reopenedSong.measures).toStrictEqual([
      {
        tick: 0,
        measure: 0,
        numerator: 4,
        denominator: 4,
      },
      {
        tick: 3840,
        measure: 1,
        numerator: 3,
        denominator: 4,
      },
    ])
  })

  it("should notify endOfSong changes when track endOfTrack changes", () => {
    const song = emptySong()
    const notifications: number[] = []

    song.onEndOfSongChanged.subscribe(() => {
      notifications.push(song.endOfSong)
    })

    song.tracks[1].addEvents(
      toTrackEvents([
        {
          type: "channel",
          subtype: "noteOn",
          channel: 0,
          noteNumber: 60,
          velocity: 100,
          deltaTime: 0,
        },
        {
          type: "channel",
          subtype: "noteOff",
          channel: 0,
          noteNumber: 60,
          velocity: 0,
          deltaTime: 960,
        },
      ]),
    )

    expect(notifications.length).toBeGreaterThan(0)
  })

  it("should trim events after the last note end across all tracks", () => {
    const song = emptySong()
    song.addTrack(emptyTrack(1))
    const [conductor, trackA, trackB] = song.tracks

    trackA.addEvent<NoteEvent>({
      type: "channel",
      subtype: "note",
      tick: 100,
      duration: 100,
      velocity: 100,
      noteNumber: 60,
    })
    trackA.addEvent<TrackEventOf<ControllerEvent>>({
      type: "channel",
      subtype: "controller",
      tick: 150,
      controllerType: 7,
      value: 100,
    })
    trackA.addEvent<TrackEventOf<ControllerEvent>>({
      type: "channel",
      subtype: "controller",
      tick: 201,
      controllerType: 7,
      value: 100,
    })

    trackB.addEvent<NoteEvent>({
      type: "channel",
      subtype: "note",
      tick: 200,
      duration: 100,
      velocity: 100,
      noteNumber: 64,
    })
    trackB.addEvent<TrackEventOf<ControllerEvent>>({
      type: "channel",
      subtype: "controller",
      tick: 300,
      controllerType: 7,
      value: 100,
    })
    trackB.addEvent<TrackEventOf<ControllerEvent>>({
      type: "channel",
      subtype: "controller",
      tick: 301,
      controllerType: 7,
      value: 100,
    })

    // Track.setTempo always writes at tick 0, so add the event directly.
    conductor.addEvent<TrackEventOf<SetTempoEvent>>({
      type: "meta",
      subtype: "setTempo",
      tick: 400,
      microsecondsPerBeat: 500000,
    })

    expect(trackA.endOfTrack).toBe(200)
    expect(trackB.endOfTrack).toBe(300)
    expect(song.trimPreview).toEqual({
      firstTrimmedTick: 301,
      removedEventCount: 2,
    })

    song.trimEventsAfterLastNote()

    // 201 stays: the global cutoff is 300, even though it is past track A's
    // own last note end.
    expect(addedTicks(trackA)).toEqual([100, 150, 201])
    expect(addedTicks(trackB)).toEqual([200, 300])
    expect(addedTicks(conductor)).toEqual([])
    expect(song.trimPreview).toBeNull()
    expect(trackA.endOfTrack).toBe(201)
    expect(trackB.endOfTrack).toBe(300)
  })

  it("should not trim anything when there are no notes", () => {
    const song = emptySong()
    const track = song.tracks[1]
    track.addEvent<TrackEventOf<ControllerEvent>>({
      type: "channel",
      subtype: "controller",
      tick: 100,
      controllerType: 7,
      value: 100,
    })

    expect(song.trimPreview).toBeNull()

    song.trimEventsAfterLastNote()

    expect(addedTicks(track)).toEqual([100])
  })

  it("should report no events after the last note when a note is final", () => {
    const song = emptySong()
    song.tracks[1].addEvent<NoteEvent>({
      type: "channel",
      subtype: "note",
      tick: 100,
      duration: 100,
      velocity: 100,
      noteNumber: 60,
    })

    expect(song.trimPreview).toBeNull()
  })
})
