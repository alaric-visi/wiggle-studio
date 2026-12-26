import "./styles/fonts.css";
import "./styles/main.css";

import { initPointer } from "./drawing/pointer";
import { addPageAtEnd, selectPage, setMovie } from "./pages";
import { setFps } from "./playback";
import { sampleMovie } from "./sample-movie";
import { loadMovie } from "./storage";
import { flash } from "./ui/badge";
import { initControls, initKeyboard } from "./ui/controls";
import { initNewDialog } from "./ui/new-dialog";
import { fitPaper, initPaper } from "./ui/paper";
import { initSaveDialog } from "./ui/save-dialog";
import { initStrip } from "./ui/strip";
import { initTools } from "./ui/tools";

async function start(): Promise<void> {
  // Everything below needs at least one page, so load before wiring up input.
  const saved = await loadMovie();
  initStrip({ onSelect: selectPage, onAdd: addPageAtEnd });
  setMovie(saved?.frames ?? sampleMovie());
  if (saved?.fps) setFps(saved.fps);

  initTools();
  initControls();
  initKeyboard();
  initNewDialog();
  initSaveDialog();
  initPointer();
  initPaper();
  fitPaper();
  if (!saved) flash("Press Play to see the bouncy ball!");
}

void start();
