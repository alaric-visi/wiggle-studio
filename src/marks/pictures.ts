/** Uncompressed pictures, which can be as big as a page, so only a few are kept. */
const open = new Map<Blob, ImageBitmap>();
const KEEP = 3;

export async function loadPicture(blob: Blob): Promise<void> {
  const picture = open.get(blob) ?? (await createImageBitmap(blob));
  open.delete(blob);
  open.set(blob, picture);
}

/** Forget the oldest pictures, apart from the ones about to be used. */
export function closeOldPictures(needed: Set<Blob>): void {
  for (const [blob, picture] of open) {
    if (open.size <= KEEP) return;
    if (needed.has(blob)) continue;
    open.delete(blob);
    picture.close();
  }
}

export function pictureFor(blob: Blob): ImageBitmap {
  const picture = open.get(blob);
  if (!picture) throw new Error("Picture isn't loaded");
  return picture;
}
