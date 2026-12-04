import { FaceLandmarker, FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import {
  FACE_LANDMARKER_MODEL_URL,
  MEDIAPIPE_WASM_URL,
  POSE_LANDMARKER_MODEL_URL,
  POSE_POINTS,
} from "@/constants/tryon";
import type { TrackerRequest, TrackerResponse } from "@/types/tryon";

type Delegate = "GPU" | "CPU";

interface WorkerScope {
  importScripts?: (...urls: string[]) => void;
  ModuleFactory?: unknown;
  postMessage: (message: TrackerResponse, transfer?: Transferable[]) => void;
  addEventListener: (type: "message", listener: (event: MessageEvent<TrackerRequest>) => void) => void;
}

const scope = globalThis as unknown as WorkerScope;

/**
 * MediaPipe loads its WASM glue with `importScripts`, which throws inside module workers.
 * Fall back to a synchronous fetch (allowed in workers) and expose `ModuleFactory` globally.
 */
const nativeImportScripts = scope.importScripts?.bind(scope);
scope.importScripts = (...urls: string[]): void => {
  for (const url of urls) {
    try {
      if (!nativeImportScripts) throw new Error("importScripts unavailable");
      nativeImportScripts(url);
    } catch {
      const xhr = new XMLHttpRequest();
      xhr.open("GET", url, false);
      xhr.send();
      if (xhr.status !== 200) throw new Error(`Could not load ${url}`);
      // The glue script declares `var ModuleFactory`; publish it on the worker scope.
      new Function(`${xhr.responseText}\n;self.ModuleFactory = ModuleFactory;`)();
    }
  }
};

let face: FaceLandmarker | null = null;
let pose: PoseLandmarker | null = null;

function post(message: TrackerResponse, transfer: Transferable[] = []): void {
  scope.postMessage(message, transfer);
}

async function create(withPose: boolean, delegate: Delegate): Promise<void> {
  const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
  face = await FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: FACE_LANDMARKER_MODEL_URL, delegate },
    runningMode: "VIDEO",
    numFaces: 1,
  });
  if (withPose) {
    pose = await PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: POSE_LANDMARKER_MODEL_URL, delegate },
      runningMode: "VIDEO",
      numPoses: 1,
    });
  }
}

async function init(withPose: boolean): Promise<void> {
  try {
    await create(withPose, "GPU");
    post({ type: "ready", delegate: "GPU" });
  } catch {
    // No WebGL2 in workers on this device: fall back to the CPU delegate.
    face?.close();
    pose?.close();
    face = null;
    pose = null;
    try {
      await create(withPose, "CPU");
      post({ type: "ready", delegate: "CPU" });
    } catch (err: unknown) {
      post({ type: "error", message: err instanceof Error ? err.message : "Could not start face tracking." });
    }
  }
}

function detect(frame: ImageBitmap, timestamp: number): void {
  let faceData: Float32Array | null = null;
  let shoulderData: Float32Array | null = null;
  try {
    const faceResult = face?.detectForVideo(frame, timestamp);
    const marks = faceResult?.faceLandmarks[0];
    if (marks) {
      faceData = new Float32Array(marks.length * 3);
      marks.forEach((m, i) => {
        faceData![i * 3] = m.x;
        faceData![i * 3 + 1] = m.y;
        faceData![i * 3 + 2] = m.z;
      });
    }
    const body = pose?.detectForVideo(frame, timestamp).landmarks[0];
    if (body) {
      const l = body[POSE_POINTS.leftShoulder];
      const r = body[POSE_POINTS.rightShoulder];
      shoulderData = new Float32Array([l.x, l.y, l.visibility ?? 0, r.x, r.y, r.visibility ?? 0]);
    }
  } finally {
    frame.close();
  }
  const transfer: Transferable[] = [];
  if (faceData) transfer.push(faceData.buffer);
  if (shoulderData) transfer.push(shoulderData.buffer);
  post({ type: "result", timestamp, face: faceData, shoulders: shoulderData }, transfer);
}

scope.addEventListener("message", (event) => {
  const msg = event.data;
  if (msg.type === "init") void init(msg.withPose);
  else if (msg.type === "detect") {
    if (!face) {
      msg.frame.close();
      post({ type: "result", timestamp: msg.timestamp, face: null, shoulders: null });
      return;
    }
    detect(msg.frame, msg.timestamp);
  }
});
