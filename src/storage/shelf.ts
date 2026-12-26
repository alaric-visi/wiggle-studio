export interface ShelfMovie {
  pageCount: number;
  cover: Blob | null;
  /** Whether this is the one being worked on. */
  current: boolean;
  open(): Promise<void>;
  bin(): Promise<void>;
}

/** The movies made in one studio. */
export interface Shelf {
  /** Newest first. */
  list(): Promise<ShelfMovie[]>;
  /** The kinds of new movie that can be started. */
  fresh: readonly { label: string; start(): void | Promise<void> }[];
}
