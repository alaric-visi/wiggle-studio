import { all } from "../dom.ts";
import { play } from "../sound.ts";
import { state } from "../state.ts";

/** Each studio has a sound button. They share one setting. */
export function initSoundButtons(): void {
  const buttons = all(".sound");
  for (const button of buttons) {
    button.onclick = () => {
      state.soundOn = !state.soundOn;
      for (const b of buttons) b.setAttribute("aria-pressed", String(state.soundOn));
      play("tap");
    };
  }
}
