import { state } from "./state.ts";

type Note = readonly [freq: number, duration: number, type?: OscillatorType, volume?: number];

/** Every sound in the app: notes played one after another, 0.1 seconds apart. */
const SOUNDS = {
  tap: [[520, 0.06]],
  page: [[660, 0.05]],
  addPage: [[440, 0.1, "triangle"]],
  copyPage: [[560, 0.1, "triangle"]],
  bin: [[180, 0.18, "triangle"]],
  wipe: [[220, 0.2, "sawtooth", 0.05]],
  undo: [[300, 0.08, "triangle"]],
  redo: [[420, 0.08, "triangle"]],
  fill: [[380, 0.15, "sine", 0.15]],
  sticker: [[720, 0.09, "square", 0.05]],
  play: [[523, 0.12, "triangle"], [784, 0.12, "triangle"]],
  magic: [[523, 0.1, "triangle"], [659, 0.1, "triangle"], [784, 0.1, "triangle"], [1047, 0.2, "triangle"]],
  saved: [[523, 0.1, "triangle"], [659, 0.1, "triangle"], [784, 0.16, "triangle"]],
} as const satisfies Record<string, readonly Note[]>;

let audio: AudioContext | null = null;

/** Play a sound. Silent if sound is off or the browser has no audio. */
export function play(name: keyof typeof SOUNDS): void {
  if (!state.soundOn) return;
  try {
    audio ??= new AudioContext();
    const start = audio.currentTime;
    SOUNDS[name].forEach((note, i) => beep(audio!, start + i * 0.1, note));
  } catch {
    // Sound is a bonus; never let it break drawing.
  }
}

function beep(ctx: AudioContext, at: number, [freq, duration, type = "sine", volume = 0.12]: Note): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.6, at + duration);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + duration + 0.02);
}
