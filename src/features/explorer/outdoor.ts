import * as T from "three";
import type { architecture } from "./architecture";
import type { Finish } from "./surfaces";
import { car } from "./cars";
import type { PlotType } from "./plots";

// Parking and outdoor living on each plot. Furniture is illustrative.
export function outdoor(
  scene: T.Scene,
  box: ReturnType<typeof architecture>,
  finish: Finish,
  type: PlotType,
) {
  function park(colour: string, x: number, z: number, turn: number) {
    const item = car(colour);
    item.position.set(x, 0.06, z);
    item.rotation.y = turn;
    scene.add(item);
  }
  // Two cars side by side, leaving a clear path to the front door.
  park("#e9ebea", 2.28, 7.75, Math.PI / 2);
  park("#59646b", -2.28, 7.75, Math.PI / 2);
}
