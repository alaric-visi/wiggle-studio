import "./styles/fonts.css";
import "./styles/main.css";

import { initPointer } from "./drawing/pointer.ts";
import { initView } from "./drawing/view.ts";
import { emit } from "./events.ts";
import { initAutosave, openLastMovie } from "./storage/library.ts";
import { initBadge } from "./ui/badge.ts";
import { initControls } from "./ui/controls.ts";
import { initDialogs } from "./ui/dialogs.ts";
import { initMoviesDialog } from "./ui/movies-dialog.ts";
import { initPaper } from "./ui/paper.ts";
import { initSaveDialog } from "./ui/save-dialog.ts";
import { initSelection } from "./ui/selection.ts";
import { initStrip } from "./ui/strip.ts";
import { initTray } from "./ui/tray.ts";

async function start(): Promise<void> {
  // The interface listens first, so that opening a movie fills it in.
  initBadge();
  initPaper();
  initView();
  initStrip();
  initControls();
  initTray();
  initDialogs();
  initSaveDialog();
  initMoviesDialog();

  // There has to be a page before anyone can draw on it.
  const firstVisit = await openLastMovie();
  emit("tool");
  initAutosave();
  initPointer();
  initSelection();
  if (firstVisit) emit("notice", "Press Play to see the bouncy ball!");
}

void start();
