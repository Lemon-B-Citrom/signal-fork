import type { TrackId } from "@signal-app/core"
import type { SendableEvent, SynthOutput } from "@signal-app/player"
import { METRONOME_TRACK_ID } from "../player/EventSource"
import { TrackMute } from "../trackMute/TrackMute"

export interface SynthEntry {
  synth: SynthOutput
  isEnabled: boolean
}

// Routing of MIDI events to multiple SynthOutputs and muting of tracks
export class GroupOutput implements SynthOutput {
  outputs: SynthEntry[] = []
  trackMute = TrackMute.empty

  private _isMetronomeEnabled = false
  private isMetronomeEnabledListeners = new Set<() => void>()
  readonly onIsMetronomeEnabledChanged = {
    subscribe: (callback: () => void) => {
      this.isMetronomeEnabledListeners.add(callback)
      return () => {
        this.isMetronomeEnabledListeners.delete(callback)
      }
    },
  }

  constructor(private readonly metronomeOutput: SynthOutput) {}

  get isMetronomeEnabled() {
    return this._isMetronomeEnabled
  }

  setIsMetronomeEnabled(enabled: boolean) {
    if (this._isMetronomeEnabled !== enabled) {
      this._isMetronomeEnabled = enabled
      this.emitIsMetronomeEnabledChanged()
    }
  }

  activate() {
    for (const o of this.outputs) {
      if (o.isEnabled) {
        o.synth.activate()
      }
    }
  }

  sendEvent(
    event: SendableEvent,
    delayTime: number,
    timestampNow: number,
    trackId?: TrackId,
  ): void {
    if (trackId === METRONOME_TRACK_ID) {
      if (this.isMetronomeEnabled) {
        this.metronomeOutput.sendEvent(event, delayTime, timestampNow, trackId)
      }
      return
    }
    if (
      trackId !== undefined &&
      !TrackMute.shouldPlayTrack(trackId)(this.trackMute)
    ) {
      return
    }
    for (const o of this.outputs) {
      if (o.isEnabled) {
        o.synth.sendEvent(event, delayTime, timestampNow, trackId)
      }
    }
  }

  private emitIsMetronomeEnabledChanged() {
    this.isMetronomeEnabledListeners.forEach((callback) => callback())
  }
}
