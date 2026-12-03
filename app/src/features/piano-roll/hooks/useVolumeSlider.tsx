import {
  isVolumeEvent,
  type TrackEventOf,
  type TrackId,
  volumeMidiEvent,
} from "@signal-app/core"
import type { ControllerEvent } from "midifile-ts"
import { useCallback, useState } from "react"
import { useHistory } from "../../../hooks/useHistory"
import { usePlayer } from "../../../hooks/usePlayer"
import { useSong } from "../../../hooks/useSong"
import { useSyncTrackQueryAtPosition } from "../../../hooks/useSyncTrackQuery"
import { useTrack } from "../../../hooks/useTrack"
import { usePianoRoll } from "../hooks/usePianoRoll"

const DEFAULT_VOLUME = 100

const selectControllerValue = (
  e: TrackEventOf<ControllerEvent> | undefined,
) => e?.value

function useCurrentVolume(trackId: TrackId) {
  const { getTrack } = useSong()
  const track = getTrack(trackId)
  return useSyncTrackQueryAtPosition(
    track,
    isVolumeEvent,
    selectControllerValue,
  )
}

export function useVolumeSlider() {
  const { selectedTrackId: trackId } = usePianoRoll()
  const { getPosition, sendEvent } = usePlayer()
  const { pushHistory } = useHistory()
  const { channel, setVolume } = useTrack(trackId)
  const [isDragging, setIsDragging] = useState(false)
  const currentVolume = useCurrentVolume(trackId)

  const setTrackVolume = useCallback(
    (volume: number) => {
      if (!isDragging) {
        // record history for the keyboard event (no dragging)
        pushHistory()
      }

      setVolume(volume, getPosition())

      if (channel !== undefined) {
        sendEvent(volumeMidiEvent(0, channel, volume))
      }
    },
    [pushHistory, setVolume, getPosition, sendEvent, channel, isDragging],
  )

  return {
    value: currentVolume ?? DEFAULT_VOLUME,
    setValue: setTrackVolume,
    onPointerDown: useCallback(() => {
      // record history only when dragging starts
      pushHistory()
      setIsDragging(true)
    }, [pushHistory]),
    onPointerUp: useCallback(() => {
      setIsDragging(false)
    }, []),
  }
}
