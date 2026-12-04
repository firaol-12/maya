import type { ProductCategory, ProductType } from "@/types/product";
import type { TryOnAdjustments, TryOnPlacement } from "@/types/tryon";

/**
 * MediaPipe runtime and model files. Only these files are downloaded; webcam frames never leave the browser.
 * The WASM version must match the installed `@mediapipe/tasks-vision` package.
 */
export const MEDIAPIPE_WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm";
export const FACE_LANDMARKER_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
export const POSE_LANDMARKER_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

/** Face mesh landmark indices used to build the head frame. */
export const FACE_POINTS = {
  /** Between the eyes, on the nose bridge. Origin of the head frame. */
  noseBridge: 168,
  foreheadTop: 10,
  chin: 152,
  /** Outer cheek edges near the ears (subject's right and left). */
  rightCheek: 234,
  leftCheek: 454,
} as const;

/** Pose landmark indices. */
export const POSE_POINTS = { leftShoulder: 11, rightShoulder: 12 } as const;

export const DEFAULT_ADJUSTMENTS: TryOnAdjustments = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  rotationX: 0,
  rotationY: 0,
  rotationZ: 0,
};

export const ADJUST_LIMITS = {
  scale: { min: 0.5, max: 2, step: 0.05 },
  offset: { min: -1, max: 1, step: 0.04 },
  /** About ±45° on each axis. */
  rotation: { min: -0.8, max: 0.8, step: 0.02 },
} as const;

/**
 * Default placement per product type. Units are face widths (cheek to cheek).
 * Head frame: origin at the nose bridge, +y up, +z out of the face.
 */
export const TRYON_PLACEMENT: Record<ProductType, TryOnPlacement> = {
  glasses: { frame: "head", width: 1.12, anchor: "front", position: [0, -0.04, 0.06], rotation: [0, 0, 0] },
  hat: { frame: "head", width: 1.25, anchor: "bottom", position: [0, 0.3, -0.42], rotation: [0.2, 0, 0] },
  necklace: { frame: "neck", width: 0.85, anchor: "top", position: [0, 0, 0.04], rotation: [0, 0, 0] },
  // One earring; it is drawn at both ears (x is mirrored for the left ear).
  earrings: { frame: "head", width: 0.12, anchor: "top", position: [0.55, -0.3, -0.45], rotation: [0, 0, 0] },
};

/** Category tweaks on top of the type defaults (for example wide hat brims). */
export const TRYON_PLACEMENT_OVERRIDES: Partial<Record<ProductCategory, Partial<TryOnPlacement>>> = {
  fedora: { width: 2 },
  bucket: { width: 1.6 },
  cap: { width: 1.2 },
  choker: { width: 0.8, anchor: "center", position: [0, 0.1, -0.33] },
  hoop: { width: 0.22 },
  stud: { width: 0.07, anchor: "center" },
};

/** Invisible head and neck shapes that hide the parts of a product that go behind the wearer. */
export const HEAD_OCCLUDER = { position: [0, -0.05, -0.65], radii: [0.52, 0.8, 0.6] } as const;
export const NECK_OCCLUDER = { position: [0, 0.3, -0.33], radius: 0.33, height: 1.2 } as const;

/** How long the face can be lost before the product is hidden, in ms. */
export const TRACKING_LOST_AFTER_MS = 400;
