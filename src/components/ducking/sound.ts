// src/components/ducking/sound.ts — the desk's audio graph (2026-11-01). Browser only, and it claims nothing.
//
// Every channel loops its own recording for as long as sound is on, heard or not, the way a desk's
// channels keep running with their faders down. A hand that takes a field moves its voice to the start of its next
// sentence (jump, 2026-12-27; until then tuning in meant arriving in the middle of one, and what was held up was
// half a figure). Otherwise the only thing that moves is gain, and it comes from the share (toGain in src/lib/ducking/mix.ts).
//
// Two things are added. A small room: a quiet channel sits further away in it than a loud one, which
// is what makes a voice seem to walk towards you as its fader comes up. It is generated here so no
// recording of anybody's room ships with the page. And a filter on the crowd, which closes as a hand
// raises a matter, the way a room blurs when you listen closely to one person. There is no other
// sound: no motor, no noise. A run through the days is one recording of its own, laid over the desk while it plays.
//
// The desk opens empty and its recordings are seated as they arrive (2026-12-27): the crowd first, because it is what
// the desk sounds like at rest, then the readings. Until then a click waited for all of them, some five megabytes.

const ROOM_SECONDS = 1.7
/** How much of a channel reaches the room, far away and close up. Dry takes the rest of the power,
 *  so distance changes how a level sounds, and not how large it is. */
const WET_FAR = 0.65
const WET_NEAR = 0.05
const FADE_IN = 0.8
/** Makes up for the headroom the recordings are rendered with. The compressor catches the peaks. */
const MASTER = 1.8
const SMOOTHING = 0.035
/** Below this a change of gain or room is not sent: a desk at rest asks nothing of the audio thread. */
const MOVED = 0.002
const RECORD_FADE = 0.12
/** How many samples a meter looks at. */
const METER_SIZE = 512
/** A little of the room around a run, so that it stands in the same place as the voices. */
const RECORD_WET = 0.16

interface Strip {
  /** where its recording goes in */
  input: AudioNode
  gain: GainNode
  dry: GainNode
  wet: GainNode
  meter: AnalyserNode
  samples: Float32Array<ArrayBuffer>
  /** what was last sent to the audio thread */
  sentGain: number
  sentWet: number
  /** its recording and the source that plays it, once it has one */
  loaded: Loaded | null
  source: AudioBufferSourceNode | null
}

export interface Seat {
  /** −1 left … 1 right */
  pan: number
  /** heard through the filter that closes as a hand raises a field */
  muffled?: boolean
}

export interface Loaded {
  buffer: AudioBuffer
  /** seconds into the buffer the loop starts and ends */
  from: number
  to: number
  /** seconds into the buffer this channel is at right now */
  at: number
}

function room(ctx: AudioContext): AudioBuffer {
  const length = Math.round(ctx.sampleRate * ROOM_SECONDS)
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let soft = 0
    for (let i = 0; i < length; i++) {
      // Decaying noise, darkened as it decays: walls take the highs first.
      const t = i / length
      soft += (Math.random() * 2 - 1 - soft) * (0.5 - 0.42 * t)
      data[i] = soft * Math.exp(-5.5 * t)
    }
  }
  return buffer
}

/** The level that is passing a meter, 0 to 1. */
function measured(at: { meter: AnalyserNode; samples: Float32Array<ArrayBuffer> } | null | undefined): number {
  if (!at) return 0
  at.meter.getFloatTimeDomainData(at.samples)
  let energy = 0
  for (const v of at.samples) energy += v * v
  return Math.sqrt(energy / at.samples.length)
}

export class Desk {
  private readonly ctx: AudioContext
  private readonly master: GainNode
  private readonly strips: Strip[] = []
  private muffler: BiquadFilterNode | null = null
  private sentCutoff = -1
  private readonly hall: ConvolverNode
  private record: { source: AudioBufferSourceNode; gain: GainNode; meter: AnalyserNode; samples: Float32Array<ArrayBuffer> } | null = null
  private awake = false

  /** Must be built inside the click that asked for sound, or a phone keeps it muted. */
  constructor(seats: readonly Seat[]) {
    // On an iPhone the silent switch would mute all of this. Sound was asked for with a button.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
    if (session) session.type = 'playback'
    const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    // A fader is smoothed anyway, so a little latency costs nothing and buys a margin against crackle.
    this.ctx = new Context({ latencyHint: 'playback' })
    void this.ctx.resume()
    const squeeze = this.ctx.createDynamicsCompressor()
    squeeze.threshold.value = -12
    squeeze.ratio.value = 3
    squeeze.attack.value = 0.01
    squeeze.release.value = 0.2
    this.master = this.ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(squeeze).connect(this.ctx.destination)
    this.hall = this.ctx.createConvolver()
    this.hall.buffer = room(this.ctx)
    this.hall.connect(this.master)
    for (const seat of seats) this.strips.push(this.strip(seat))
  }

  private strip(seat: Seat): Strip {
    const gain = this.ctx.createGain()
    gain.gain.value = 0
    const pan = this.ctx.createStereoPanner()
    pan.pan.value = seat.pan
    const dry = this.ctx.createGain()
    const wet = this.ctx.createGain()
    const meter = this.ctx.createAnalyser()
    meter.fftSize = METER_SIZE
    let input: AudioNode = gain
    if (seat.muffled) {
      this.muffler = this.ctx.createBiquadFilter()
      this.muffler.type = 'lowpass'
      this.muffler.Q.value = 0.5
      this.muffler.connect(gain)
      input = this.muffler
    }
    gain.connect(pan)
    pan.connect(dry).connect(this.master)
    pan.connect(wet).connect(this.hall)
    gain.connect(meter)
    return { input, gain, dry, wet, meter, samples: new Float32Array(meter.fftSize), sentGain: 0, sentWet: -1, loaded: null, source: null }
  }

  /** The room comes up with the first sound in it, not before. */
  private wake(): void {
    if (this.awake) return
    this.awake = true
    this.master.gain.setTargetAtTime(MASTER, this.ctx.currentTime, FADE_IN / 3)
  }

  async decode(url: string): Promise<AudioBuffer> {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${url}: ${response.status}`)
    return this.ctx.decodeAudioData(await response.arrayBuffer())
  }

  /** Gives a channel its recording, which loops from here on for as long as the desk is open. */
  seat(c: number, loaded: Loaded): void {
    this.strips[c]!.loaded = loaded
    this.start(c, loaded.at)
    this.wake()
  }

  /** Moves a channel to another moment of its loop: a hand that takes a field is given the start of a sentence. */
  jump(c: number, intoLoop: number): void {
    const loaded = this.strips[c]!.loaded
    if (loaded) this.start(c, loaded.from + intoLoop)
  }

  private start(c: number, at: number): void {
    const strip = this.strips[c]!
    strip.source?.stop()
    const source = this.ctx.createBufferSource()
    source.buffer = strip.loaded!.buffer
    source.loop = true
    source.loopStart = strip.loaded!.from
    source.loopEnd = strip.loaded!.to
    source.connect(strip.input)
    source.start(0, at)
    strip.source = source
  }

  /** The audio clock, in seconds. A run's day is read off it, so the faders cannot drift from the voices. */
  get now(): number {
    return this.ctx.currentTime
  }

  /** Plays a run from `at` seconds in, and says on the audio clock when its start would have sounded. */
  playRecord(buffer: AudioBuffer, at: number): number {
    this.stopRecord()
    const now = this.ctx.currentTime
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    const gain = this.ctx.createGain()
    gain.gain.value = 0
    gain.gain.setTargetAtTime(1, now, RECORD_FADE)
    source.connect(gain).connect(this.master)
    const wet = this.ctx.createGain()
    wet.gain.value = RECORD_WET
    gain.connect(wet).connect(this.hall)
    source.start(now, at)
    const meter = this.ctx.createAnalyser()
    meter.fftSize = METER_SIZE
    gain.connect(meter)
    this.record = { source, gain, meter, samples: new Float32Array(meter.fftSize) }
    this.wake()
    return now - at
  }

  stopRecord(): void {
    if (!this.record) return
    const { source, gain } = this.record
    this.record = null
    const now = this.ctx.currentTime
    gain.gain.setTargetAtTime(0, now, RECORD_FADE)
    source.stop(now + RECORD_FADE * 6)
  }

  /** One frame of the mix: an amplitude per channel, how near it stands (0 far … 1 close), and where
   *  the crowd's filter is, in Hz. */
  set(gains: readonly number[], near: readonly number[], cutoff: number): void {
    const now = this.ctx.currentTime
    if (Math.abs(cutoff - this.sentCutoff) > 1) {
      this.sentCutoff = cutoff
      this.muffler?.frequency.setTargetAtTime(cutoff, now, SMOOTHING * 3)
    }
    this.strips.forEach((strip, c) => {
      const gain = gains[c]!
      // Zero always goes through: a channel that fell to the floor has to end up silent.
      if (Math.abs(gain - strip.sentGain) > MOVED || (gain === 0 && strip.sentGain !== 0)) {
        strip.sentGain = gain
        strip.gain.gain.setTargetAtTime(gain, now, SMOOTHING)
      }
      const wet = WET_NEAR + (WET_FAR - WET_NEAR) * (1 - near[c]!)
      if (Math.abs(wet - strip.sentWet) > MOVED) {
        strip.sentWet = wet
        strip.wet.gain.setTargetAtTime(wet, now, SMOOTHING * 3)
        strip.dry.gain.setTargetAtTime(Math.sqrt(1 - wet * wet), now, SMOOTHING * 3)
      }
    })
  }

  /** The level actually leaving a channel right now, 0 to 1, for its meter. */
  level(c: number): number {
    return measured(this.strips[c])
  }

  /** The same for the run that is playing, which is one recording for all fields. */
  recordLevel(): number {
    return measured(this.record)
  }

  close(): void {
    this.record?.source.stop()
    for (const strip of this.strips) strip.source?.stop()
    void this.ctx.close()
  }
}
