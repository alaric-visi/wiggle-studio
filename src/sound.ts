import { state } from "./state";

let audio: AudioContext | null = null;

/** A short rising beep. Silent if sound is off or the browser has no audio. */
export function blip(freq = 520, duration = 0.08, type: OscillatorType = "sine", volume = 0.12): void {
  if (!state.soundOn) return;
  try {
    audio ??= new AudioContext();
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.6, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(now + duration + 0.02);
  } catch {
    // Sound is a bonus; never let it break drawing.
  }
}
