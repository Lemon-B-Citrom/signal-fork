import { describe, expect, it } from "vitest"
import type { TrackEvent } from "./TrackEvent"
import {
  getControllerEventWithType,
  getProgramChangeEvent,
  getStatusEvents,
  getTempoEvent,
  getVolume,
} from "./selectors"

describe("event selectors", () => {
  it("picks the last matching event on duplicate ticks in ascending arrays", () => {
    const events: TrackEvent[] = [
      {
        id: 1,
        tick: 100,
        type: "channel",
        subtype: "controller",
        controllerType: 7,
        value: 40,
      },
      {
        id: 2,
        tick: 100,
        type: "channel",
        subtype: "controller",
        controllerType: 7,
        value: 90,
      },
      {
        id: 3,
        tick: 100,
        type: "channel",
        subtype: "programChange",
        value: 5,
      },
      {
        id: 4,
        tick: 100,
        type: "channel",
        subtype: "programChange",
        value: 12,
      },
      {
        id: 5,
        tick: 200,
        type: "channel",
        subtype: "controller",
        controllerType: 7,
        value: 110,
      },
    ]

    expect(getVolume(100)(events)?.id).toBe(2)
    expect(getControllerEventWithType(7, 150)(events)?.id).toBe(2)
    expect(getProgramChangeEvent(100)(events)?.id).toBe(4)
  })

  it("picks the last matching event on duplicate ticks in descending fallback", () => {
    const events: TrackEvent[] = [
      {
        id: 3,
        tick: 200,
        type: "meta",
        subtype: "setTempo",
        microsecondsPerBeat: 400000,
      },
      {
        id: 1,
        tick: 100,
        type: "meta",
        subtype: "setTempo",
        microsecondsPerBeat: 500000,
      },
      {
        id: 2,
        tick: 100,
        type: "meta",
        subtype: "setTempo",
        microsecondsPerBeat: 600000,
      },
    ]

    expect(getTempoEvent(150)(events)?.id).toBe(2)
  })

  it("getStatusEvents returns the last event per type up to tick", () => {
    const events: TrackEvent[] = [
      {
        id: 1,
        tick: 0,
        type: "channel",
        subtype: "controller",
        controllerType: 7,
        value: 50,
      },
      {
        id: 2,
        tick: 0,
        type: "channel",
        subtype: "controller",
        controllerType: 7,
        value: 80,
      },
      {
        id: 3,
        tick: 10,
        type: "channel",
        subtype: "controller",
        controllerType: 10,
        value: 64,
      },
      {
        id: 4,
        tick: 20,
        type: "channel",
        subtype: "programChange",
        value: 3,
      },
      {
        id: 5,
        tick: 20,
        type: "channel",
        subtype: "programChange",
        value: 8,
      },
      {
        id: 6,
        tick: 30,
        type: "channel",
        subtype: "pitchBend",
        value: 8192,
      },
      {
        id: 7,
        tick: 100,
        type: "channel",
        subtype: "controller",
        controllerType: 7,
        value: 120,
      },
    ]

    const status = getStatusEvents(50)(events)
    expect(status.map((e) => e.id)).toStrictEqual([2, 3, 5, 6])
  })
})
