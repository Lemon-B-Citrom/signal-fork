import {
  isPanEvent,
  panMidiEvent,
  type TrackEventOf,
  type TrackId,
} from "@signal-app/core"
import type { ControllerEvent } from "midifile-ts"
import { useCallback, useState } from "react"
import { useHistory } from "../../../hooks/useHistory"
import { usePlayer } from "../../../hooks/usePlayer"
import { useSong } from "../../../hooks/useSong"
import { useSyncTrackQueryAtPosition } from "../../../hooks/useSyncTrackQuery"
import { useTrack } from "../../../hooks/useTrack"
import { usePianoRoll } from "./usePianoRoll"

const PAN_CENTER = 64

const selectControllerValue = (
  e: TrackEventOf<ControllerEvent> | undefined,
) => e?.value

function useCurrentPan(trackId: TrackId) {
  const { getTrack } = useSong()
  const track = getTrack(trackId)
  return useSyncTrackQueryAtPosition(track, isPanEvent, selectControllerValue)
}

export function usePanSlider() {
  const { selectedTrackId: trackId } = usePianoRoll()
  const { getPosition, sendEvent } = usePlayer()
  const { pushHistory } = useHistory()
  const { channel, setPan } = useTrack(trackId)
  const [isDragging, setIsDragging] = useState(false)
  const currentPan = useCurrentPan(trackId)

  const setTrackPan = useCallback(
    (pan: number) => {
      if (!isDragging) {
        // record history for the keyboard event (no dragging)
        pushHistory()
      }

      setPan(pan, getPosition())

      if (channel !== undefined) {
        sendEvent(panMidiEvent(0, channel, pan))
      }
    },
    [pushHistory, setPan, getPosition, sendEvent, channel, isDragging],
  )

  return {
    value: currentPan ?? PAN_CENTER,
    setValue: setTrackPan,
    defaultValue: PAN_CENTER,
    onPointerDown: useCallback(() => {
      pushHistory()
      setIsDragging(true)
    }, [pushHistory]),
    onPointerUp: useCallback(() => {
      setIsDragging(false)
    }, []),
  }
}
