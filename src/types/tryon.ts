/** Messages sent from the page to the tracking worker. */
export type TrackerRequest =
  | { type: "init"; withPose: boolean }
  | { type: "detect"; frame: ImageBitmap; timestamp: number };

/** Messages sent from the tracking worker back to the page. */
export type TrackerResponse =
  | { type: "ready"; delegate: "GPU" | "CPU" }
  | { type: "error"; message: string }
  | {
      type: "result";
      timestamp: number;
      /** 478 face landmarks as x, y, z triples (normalized to the frame), or null when no face is found. */
      face: Float32Array | null;
      /** Left and right shoulder as x, y, visibility triples, or null when pose tracking is off or no body is found. */
      shoulders: Float32Array | null;
    };

export type TrackerStatus = "idle" | "loading" | "ready" | "error";

/** Latest tracking data, read every render frame by the overlay. */
export interface TrackingSnapshot {
  face: Float32Array | null;
  shoulders: Float32Array | null;
  /** Source video size, needed to map normalized landmarks onto the displayed (cropped) video. */
  videoWidth: number;
  videoHeight: number;
  /** `performance.now()` of the frame the data came from. */
  timestamp: number;
}

/** Which point of the model's bounding box is pinned to the placement position. */
export type ModelAnchor = "front" | "bottom" | "top" | "center";

/** Where a product sits, in face widths, relative to the head frame (or neck frame for necklaces). */
export interface TryOnPlacement {
  frame: "head" | "neck";
  /** Target model width in face widths. */
  width: number;
  anchor: ModelAnchor;
  position: [number, number, number];
  rotation: [number, number, number];
}

/** User-controlled fine-tuning applied on top of the tracked position. */
export interface TryOnAdjustments {
  /** Size multiplier, 1 = automatic fit. */
  scale: number;
  /** Offset in face widths; positive x moves right on screen, positive y moves up. */
  offsetX: number;
  offsetY: number;
  /**
   * Extra rotation in radians around the product's own pivot.
   * x tips it forward/back, y turns it left/right, z tilts it sideways.
   */
  rotationX: number;
  rotationY: number;
  rotationZ: number;
}
