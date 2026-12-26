/**
 * Something that happened to the movie and can be flipped: once to undo it,
 * again to redo it.
 */
export interface Change {
  /** Memory this change holds on to. */
  readonly bytes: number;
  flip(): void | Promise<void>;
}

/** Undo and redo for the whole movie, within a fixed amount of memory. */
export class History {
  private readonly budget: number;
  private done: Change[] = [];
  private undone: Change[] = [];
  private flipping = false;

  constructor(budget: number) {
    this.budget = budget;
  }

  get canUndo(): boolean {
    return this.done.length > 0;
  }

  get canRedo(): boolean {
    return this.undone.length > 0;
  }

  get bytes(): number {
    return [...this.done, ...this.undone].reduce((sum, change) => sum + change.bytes, 0);
  }

  /** Record a change that has already been made. The newest change is always kept. */
  push(change: Change): void {
    this.undone = [];
    this.done.push(change);
    let bytes = this.bytes;
    while (bytes > this.budget && this.done.length > 1) bytes -= this.done.shift()!.bytes;
  }

  clear(): void {
    this.done = [];
    this.undone = [];
  }

  undo(): Promise<boolean> {
    return this.move(this.done, this.undone);
  }

  redo(): Promise<boolean> {
    return this.move(this.undone, this.done);
  }

  /** Flip the latest change in one list and move it to the other. False if there was nothing to do. */
  private async move(from: Change[], to: Change[]): Promise<boolean> {
    const change = from.at(-1);
    if (!change || this.flipping) return false;
    this.flipping = true;
    try {
      await change.flip();
      from.pop();
      to.push(change);
      return true;
    } finally {
      this.flipping = false;
    }
  }
}

/** Several changes undone and redone as one. */
export function together(changes: Change[]): Change {
  const order = [...changes];
  return {
    bytes: changes.reduce((sum, change) => sum + change.bytes, 0),
    async flip() {
      // Undo the last one first; redo then runs them in their original order.
      order.reverse();
      for (const change of order) await change.flip();
    },
  };
}
