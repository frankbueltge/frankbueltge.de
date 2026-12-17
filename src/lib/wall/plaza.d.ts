/** The camera's settings; the diner's own module reads them on every frame. */
export declare const P: {
  land: { eye: number[]; look: number[]; fov: number; aspect: number; tilt: number; at: number }
  port: { eye: number[]; look: number[]; fov: number; aspect: number; tilt: number; at: number }
}

export interface Plaza {
  /** where the pointer is, -1 to 1 on both axes */
  look: (x: number, y: number) => void
  /** start or stop the frames */
  run: (on: boolean) => void
  draw: (time: number, rain?: boolean) => void
}

/** Starts the plaza on a canvas; null without WebGL2 or when a layer does not load. */
export declare function o(
  canvas: HTMLCanvasElement,
  layers: { far: string; near: string; matte: string },
  options?: { phone?: boolean; upright?: () => boolean },
): Promise<Plaza | null>
