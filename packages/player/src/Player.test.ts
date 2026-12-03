import { afterEach, describe, expect, it, vi } from "vitest"
import { Player } from "./Player.js"

describe("Player", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("does not schedule a position sync after finalizeStop", () => {
    const timerCallbacks: (() => void)[] = []
    const raf = vi.fn(() => 1)
    const cancelRaf = vi.fn()

    vi.stubGlobal("window", {
      setInterval: vi.fn((cb: () => void) => {
        timerCallbacks.push(cb)
        return 42
      }),
    })
    vi.stubGlobal("clearInterval", vi.fn())
    vi.stubGlobal("requestAnimationFrame", raf)
    vi.stubGlobal("cancelAnimationFrame", cancelRaf)

    const output = {
      sendEvent: vi.fn(),
      activate: vi.fn(),
    }
    const player = new Player(output, {
      timebase: 480,
      endOfSong: 10,
      getEvents: () => [],
      getCurrentStateEvents: () => [],
    })

    player.play()
    expect(output.activate).toHaveBeenCalledTimes(1)
    expect(timerCallbacks).toHaveLength(1)

    // First timer tick triggers shouldStop (scheduledTick >= endOfSong = 10)
    timerCallbacks[0]()

    expect(player.isPlaying).toBe(false)
    expect(raf).not.toHaveBeenCalled()
  })

  it("cancels pending position sync on stop and resets raf id even without cancelAnimationFrame", () => {
    const timerCallbacks: (() => void)[] = []
    let nextRafId = 1
    const raf = vi.fn(() => nextRafId++)

    vi.stubGlobal("window", {
      setInterval: vi.fn((cb: () => void) => {
        timerCallbacks.push(cb)
        return 42
      }),
    })
    vi.stubGlobal("clearInterval", vi.fn())
    vi.stubGlobal("requestAnimationFrame", raf)
    vi.stubGlobal("cancelAnimationFrame", undefined)

    const player = new Player(
      { sendEvent: vi.fn(), activate: vi.fn() },
      {
        timebase: 480,
        endOfSong: 100000,
        getEvents: () => [],
        getCurrentStateEvents: () => [],
      },
    )

    player.play()
    expect(timerCallbacks).toHaveLength(1)
    timerCallbacks[0]()
    expect(raf).toHaveBeenCalledTimes(1)

    player.stop()
    // Simulate a new seek + playback tick before previous RAF fired
    player.position = 0
    timerCallbacks[0]()
    // Should schedule stop and return without scheduling RAF
    expect(player.isPlaying).toBe(false)

    // Restarting playback can schedule RAF again because rafId was cleared
    player.play()
    expect(timerCallbacks).toHaveLength(2)
    timerCallbacks[1]()
    expect(raf).toHaveBeenCalledTimes(2)
  })
})
