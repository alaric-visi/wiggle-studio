/** Hand a file to the browser's normal download. */
export function download(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Leave the browser time to start reading the file before freeing it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Today in local time, as YYYY-MM-DD. */
export function dateStamp(): string {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
