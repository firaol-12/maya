import type { TrackerRequest, TrackerResponse } from "@/types/tryon";

export interface TrackerBridge {
  /** Sends one frame for detection. The bitmap is transferred to the worker and must not be reused. */
  detect: (frame: ImageBitmap, timestamp: number) => void;
  dispose: () => void;
}

/**
 * Starts the MediaPipe worker (face landmarks, plus pose for necklaces) and relays its messages.
 * All inference happens inside the worker; frames never leave the browser.
 */
export function createTrackerBridge(withPose: boolean, onMessage: (msg: TrackerResponse) => void): TrackerBridge {
  const worker = new Worker(new URL("./tracker.worker.ts", import.meta.url), { type: "module" });
  worker.addEventListener("message", (e: MessageEvent<TrackerResponse>) => onMessage(e.data));
  worker.addEventListener("error", (e: ErrorEvent) => {
    onMessage({ type: "error", message: e.message || "The face tracking worker crashed." });
  });
  const send = (msg: TrackerRequest, transfer: Transferable[] = []): void => worker.postMessage(msg, transfer);
  send({ type: "init", withPose });
  return {
    detect: (frame, timestamp) => send({ type: "detect", frame, timestamp }, [frame]),
    dispose: () => worker.terminate(),
  };
}
