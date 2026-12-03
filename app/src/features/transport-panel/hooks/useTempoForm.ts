import { isSetTempoEvent, type TrackEventOf } from "@signal-app/core"
import { DEFAULT_TEMPO } from "@signal-app/player"
import type { SetTempoEvent } from "midifile-ts"
import { useCallback } from "react"
import { useConductorTrack } from "../../../hooks/useConductorTrack"
import { usePlayer } from "../../../hooks/usePlayer"
import { useSong } from "../../../hooks/useSong"
import { useSyncTrackQueryAtPosition } from "../../../hooks/useSyncTrackQuery"

const selectTempo = (e: TrackEventOf<SetTempoEvent> | undefined) =>
  e ? 60000000 / e.microsecondsPerBeat : DEFAULT_TEMPO

export function useTempoForm() {
  const { conductorTrack } = useSong()
  const { getPosition, setCurrentTempo } = usePlayer()
  const { setTempo } = useConductorTrack()

  return {
    get tempo() {
      return useSyncTrackQueryAtPosition(
        conductorTrack,
        isSetTempoEvent,
        selectTempo,
      )
    },
    changeTempo: useCallback(
      (bpm: number) => {
        setTempo(bpm, getPosition())
        setCurrentTempo(bpm)
      },
      [setTempo, getPosition, setCurrentTempo],
    ),
  }
}
