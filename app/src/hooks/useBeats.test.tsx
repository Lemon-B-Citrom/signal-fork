/** biome-ignore-all lint/suspicious/noExplicitAny: ignore in test */
import { emptySong, SongStore } from "@signal-app/core"
import { act, renderHook } from "@testing-library/react"
import { createStore, Provider } from "jotai"
import type { ReactNode } from "react"
import { describe, expect, it } from "vitest"
import type RootStore from "../stores/RootStore"
import { BeatsProvider, createBeatsScope, useBeats } from "./useBeats"
import { createQuantizerScope, QuantizerProvider } from "./useQuantizer"
import { StoreContext } from "./useStores"
import {
  createTickScrollScope,
  TickScrollProvider,
  useTickScroll,
} from "./useTickScroll"

function createWrapper() {
  const rootAtomStore = createStore()
  const songStore = new SongStore()
  songStore.song = emptySong()
  const mockRootStore = {
    songStore,
    player: {
      position: 0,
      isPlaying: false,
      onPositionChanged: { subscribe: () => () => {} },
      onIsPlayingChanged: { subscribe: () => () => {} },
    },
  } as any as RootStore

  const tickScrollScope = createTickScrollScope(rootAtomStore)
  const quantizerScope = createQuantizerScope(tickScrollScope)
  const beatsScope = createBeatsScope(quantizerScope)

  const wrapper = ({ children }: { children: ReactNode }) => (
    <StoreContext.Provider value={mockRootStore}>
      <Provider store={rootAtomStore}>
        <TickScrollProvider
          scope={tickScrollScope}
          minScaleX={0.15}
          maxScaleX={15}
        >
          <QuantizerProvider scope={quantizerScope} quantize={8}>
            <BeatsProvider scope={beatsScope}>{children}</BeatsProvider>
          </QuantizerProvider>
        </TickScrollProvider>
      </Provider>
    </StoreContext.Provider>
  )

  return { wrapper, songStore, tickScrollScope }
}

describe("useBeats & bufferedTickRange", () => {
  it("keeps bufferedTickRange reference stable within a scroll bucket and derives beats synchronously", () => {
    const { wrapper } = createWrapper()
    let renderCount = 0

    const { result } = renderHook(
      () => {
        renderCount += 1
        const tickScroll = useTickScroll()
        return {
          beats: useBeats(),
          bufferedTickRange: tickScroll.bufferedTickRange,
          setCanvasWidth: tickScroll.setCanvasWidth,
          setScrollLeftInPixels: tickScroll.setScrollLeftInPixels,
        }
      },
      { wrapper },
    )

    expect(result.current.bufferedTickRange).toEqual([0, 0])

    act(() => {
      result.current.setCanvasWidth(800)
    })

    const initialRange = result.current.bufferedTickRange
    const initialBeats = result.current.beats
    expect(initialBeats.length).toBeGreaterThan(0)
    // Symmetric right margin covers >= 2 * stepPx (800) + canvasWidth (800) = 1600px
    expect(initialRange[1]).toBeGreaterThan(initialRange[0])
    const rendersBeforeSubBucketScroll = renderCount

    // Sub-bucket scroll: bufferedTickRange & beats stay identical in reference
    act(() => {
      result.current.setScrollLeftInPixels(100)
    })

    expect(result.current.bufferedTickRange).toBe(initialRange)
    expect(result.current.beats).toBe(initialBeats)

    // Cross bucket boundary (stepPx = 400): updates in a single render pass (no double render)
    const rendersBeforeCrossBucket = renderCount
    act(() => {
      result.current.setScrollLeftInPixels(500)
    })

    expect(result.current.bufferedTickRange).not.toBe(initialRange)
    expect(result.current.beats).not.toBe(initialBeats)
    expect(renderCount - rendersBeforeCrossBucket).toBe(1)
    expect(rendersBeforeSubBucketScroll).toBeGreaterThan(0)
  })
})
