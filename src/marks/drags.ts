import { HEIGHT, WIDTH } from "../config.ts";
import type { Point } from "../types.ts";
import type { Placement } from "./placement.ts";

/** Works out what a drag has done to a placement, from where the finger is now. */
export type Drag = (p: Point) => Placement;

const SMALLEST = 40;
const LARGEST = 3200;
/** How near to straight, in radians, settles on straight. */
const STRAIGHT = 0.07;

export function moving(from: Point, at: Placement): Drag {
  // Keep its middle on the paper, so it can't get lost.
  return (p) => ({
    ...at,
    x: Math.max(0, Math.min(WIDTH, at.x + p.x - from.x)),
    y: Math.max(0, Math.min(HEIGHT, at.y + p.y - from.y)),
  });
}

/** Turning and resizing at once: round the middle, and nearer to it or further away. */
export function turning(from: Point, at: Placement): Drag {
  const reach = (p: Point): number => Math.hypot(p.x - at.x, p.y - at.y);
  const direction = (p: Point): number => Math.atan2(p.y - at.y, p.x - at.x);
  const startReach = Math.max(1, reach(from));
  const startDirection = direction(from);
  return (p) => {
    const turned = at.angle + direction(p) - startDirection;
    const nearest = Math.round(turned / (Math.PI / 2)) * (Math.PI / 2);
    return {
      ...at,
      size: Math.max(SMALLEST, Math.min(LARGEST, (at.size * reach(p)) / startReach)),
      angle: Math.abs(turned - nearest) < STRAIGHT ? nearest : turned,
    };
  };
}
