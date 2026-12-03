import { Beat, type Measure } from "@signal-app/core"
import { atom, useAtomValue, useSetAtom, useStore } from "jotai"
import { useHydrateAtoms } from "jotai/utils"
import type { Store } from "jotai/vanilla/store"
import { createScope, ScopeProvider } from "jotai-scope"
import { useLayoutEffect } from "react"
import { useSong } from "./useSong"
import { bufferedTickRangeAtom, transformAtom } from "./useTickScroll"

export type BeatWithX = Beat & {
  readonly x: number
}

export const createBeatsScope = (parentStore: Store) =>
  createScope({
    atoms: [measuresAtom, timebaseAtom],
    parentStore,
  })

export function BeatsProvider({
  scope,
  children,
}: {
  scope: Store
  children: React.ReactNode
}) {
  const { measures, timebase } = useSong()
  const setMeasures = useSetAtom(measuresAtom, { store: scope })
  const setTimebase = useSetAtom(timebaseAtom, { store: scope })

  useHydrateAtoms(
    [
      [measuresAtom, measures],
      [timebaseAtom, timebase],
    ],
    { store: scope },
  )

  useLayoutEffect(() => {
    setMeasures(measures)
  }, [measures, setMeasures])

  useLayoutEffect(() => {
    setTimebase(timebase)
  }, [timebase, setTimebase])

  return <ScopeProvider scope={scope}>{children}</ScopeProvider>
}

export function useBeats(store: Store = useStore()) {
  return useAtomValue(beatsAtom, { store })
}

// atoms
const measuresAtom = atom<Measure[]>([])
const timebaseAtom = atom(480)
const beatsAtom = atom<BeatWithX[]>((get) => {
  const measures = get(measuresAtom)
  const timebase = get(timebaseAtom)
  const transform = get(transformAtom)
  const bufferedTickRange = get(bufferedTickRangeAtom)
  return Beat.createInRange(measures, timebase, bufferedTickRange).map((b) => ({
    ...b,
    x: Math.round(transform.getX(b.tick)),
  }))
})
