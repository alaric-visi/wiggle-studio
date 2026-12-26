import { all, byId } from "../dom.ts";

/** Make every dialog's close buttons work, and close it when the space around it is tapped. */
export function initDialogs(): void {
  for (const dialog of document.querySelectorAll("dialog")) {
    for (const button of all("[data-close]", dialog)) button.onclick = () => dialog.close();
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog && !dialog.classList.contains("busy")) dialog.close();
    });
    dialog.addEventListener("cancel", (e) => {
      if (dialog.classList.contains("busy")) e.preventDefault();
    });
  }
}

export function dialogById(id: string): HTMLDialogElement {
  return byId<HTMLDialogElement>(id);
}
