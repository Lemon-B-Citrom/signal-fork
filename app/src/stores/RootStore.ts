import {
  BluetoothMIDIDeviceStore,
  MIDIDeviceStore,
  MIDIInput,
  SongStore,
} from "@signal-app/core"
import { Player, SoundFont, SoundFontSynth } from "@signal-app/player"
import { isRunningInElectron } from "../helpers/platform"
import { EventSource } from "../player/EventSource"
import { AutoSaveService } from "../services/AutoSaveService"
import { GroupOutput } from "../services/GroupOutput"
import { MIDIMonitor } from "../services/MIDIMonitor"
import { MIDIRecorder } from "../services/MIDIRecorder"
import { registerReactions } from "./reactions"

export default class RootStore {
  readonly songStore = new SongStore()
  readonly midiDeviceStore: MIDIDeviceStore
  readonly player: Player
  readonly synth: SoundFontSynth
  readonly metronomeSynth: SoundFontSynth
  readonly synthGroup: GroupOutput
  readonly midiInput: MIDIInput
  readonly midiRecorder: MIDIRecorder
  readonly midiMonitor: MIDIMonitor
  readonly bluetoothMIDIDeviceStore: BluetoothMIDIDeviceStore
  readonly autoSaveService: AutoSaveService
  private metronomeSetupPromise: Promise<void> | null = null

  constructor() {
    const context = new (window.AudioContext || window.webkitAudioContext)()
    this.synth = new SoundFontSynth(context)
    this.metronomeSynth = new SoundFontSynth(context)
    this.synthGroup = new GroupOutput(this.metronomeSynth)
    this.synthGroup.outputs.push({ synth: this.synth, isEnabled: true })

    const eventSource = new EventSource(
      this.songStore,
      () => this.synthGroup.isMetronomeEnabled,
    )
    this.player = new Player(this.synthGroup, eventSource)

    this.midiDeviceStore = new MIDIDeviceStore()
    this.midiInput = new MIDIInput(this.midiDeviceStore)
    this.bluetoothMIDIDeviceStore = new BluetoothMIDIDeviceStore(this.midiInput)
    this.midiRecorder = new MIDIRecorder(
      this.songStore,
      this.player,
      this.midiDeviceStore,
      this.midiInput,
    )
    this.midiMonitor = new MIDIMonitor(this.player, this.midiDeviceStore)

    this.midiInput.on("midiMessage", (e) => {
      this.midiMonitor.onMessage(e)
    })

    this.autoSaveService = new AutoSaveService(this.songStore)

    registerReactions(this)
  }

  async init() {
    await this.synth.setup()
    if (this.synthGroup.isMetronomeEnabled) {
      this.setupMetronomeSynth()
    } else {
      const unsubscribe = this.synthGroup.onIsMetronomeEnabledChanged.subscribe(
        () => {
          if (this.synthGroup.isMetronomeEnabled) {
            unsubscribe()
            this.setupMetronomeSynth()
          }
        },
      )
    }
    this.autoSaveService.startAutoSave()
    this.bluetoothMIDIDeviceStore.autoConnect()
  }

  private setupMetronomeSynth(): Promise<void> {
    this.metronomeSetupPromise ??= (async () => {
      await this.synth.setup()
      const data = await loadMetronomeSoundFontData()
      await this.metronomeSynth.loadSoundFont(await SoundFont.load(data))
    })()
    return this.metronomeSetupPromise
  }
}

async function loadMetronomeSoundFontData() {
  if (isRunningInElectron()) {
    return await window.electronAPI.readFile(
      "./assets/soundfonts/A320U_drums.sf2",
    )
  }
  const soundFontURL =
    "https://cdn.jsdelivr.net/gh/ryohey/signal@6959f35/public/A320U_drums.sf2"
  const response = await fetch(soundFontURL)
  const data = await response.arrayBuffer()
  return data
}
