// lib/metronome.ts: one Web Audio click scheduler shared by the BPM game, the tap tempo
// tool and the metronome tool. A 25ms timer fills a 150ms lookahead window with clicks
// scheduled on the AudioContext clock (sample-accurate, immune to main-thread jank);
// visual callbacks fire via setTimeout at the same offsets.

export const LOOKAHEAD_SEC = 0.15;
export const TICK_MS = 25;

/** Beat times in [nextTime, horizon), stepping by beatSec. Pure: unit-tested. */
export function beatsInWindow(nextTime: number, horizon: number, beatSec: number): number[] {
  if (!(beatSec > 0)) return [];
  const times: number[] = [];
  for (let t = nextTime; t < horizon; t += beatSec) times.push(t);
  return times;
}

export function playClick(ctx: AudioContext, time: number, accent = false, volume = 1) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = accent ? 1500 : 1000;
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
  osc.start(time);
  osc.stop(time + 0.05);
}

type StartOptions = {
  /** Read on every beat, so tempo changes apply from the next click without a restart. */
  getBpm: () => number;
  /** Called (on the main thread) when each click sounds. `beat` counts from 0. */
  onBeat?: (beat: number) => void;
  /** Accent beat 0 of every bar of this many beats. 0/undefined = no accents. */
  getBeatsPerBar?: () => number;
};

export class ClickScheduler {
  private ctx: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private visuals: ReturnType<typeof setTimeout>[] = [];
  private nextTime = 0;
  private beat = 0;

  get running() {
    return this.timer !== null;
  }

  /** Create/resume the AudioContext. Call from a user gesture on iOS. */
  context(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  start({ getBpm, onBeat, getBeatsPerBar }: StartOptions) {
    this.stop();
    const ctx = this.context();
    this.nextTime = ctx.currentTime + 0.1;
    this.beat = 0;

    const schedule = () => {
      while (this.nextTime < ctx.currentTime + LOOKAHEAD_SEC) {
        const time = this.nextTime;
        const perBar = getBeatsPerBar?.() ?? 0;
        const beat = this.beat;
        playClick(ctx, time, perBar > 1 && beat % perBar === 0);
        if (onBeat) {
          const t = setTimeout(() => onBeat(beat), Math.max(0, (time - ctx.currentTime) * 1000));
          this.visuals.push(t);
          if (this.visuals.length > 64) this.visuals.splice(0, 32); // fired long ago
        }
        this.beat += 1;
        this.nextTime += 60 / Math.max(1, getBpm());
      }
    };
    schedule();
    this.timer = setInterval(schedule, TICK_MS);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.visuals.forEach(clearTimeout);
    this.visuals = [];
  }

  close() {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }
}
