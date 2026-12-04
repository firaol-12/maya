"use client";
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { createTrackerBridge } from "@/lib/mediapipe/face-landmarker";
import type { TrackerResponse, TrackerStatus, TrackingSnapshot } from "@/types/tryon";

interface UseFaceLandmarksOptions {
  /** Start the worker only once the camera is streaming. */
  enabled: boolean;
  /** Also run pose tracking (shoulders), used for necklaces. */
  withPose: boolean;
}

interface UseFaceLandmarks {
  status: TrackerStatus;
  error: string | null;
  /** Updated in place on every result; read it inside `useFrame` instead of re-rendering. */
  snapshotRef: RefObject<TrackingSnapshot>;
}

type VideoWithFrameCallback = HTMLVideoElement & {
  requestVideoFrameCallback?: (cb: () => void) => number;
  cancelVideoFrameCallback?: (handle: number) => void;
};

/**
 * Streams webcam frames to the MediaPipe worker, one frame in flight at a time,
 * and keeps the latest landmarks in a ref.
 */
export function useFaceLandmarks(
  videoRef: RefObject<HTMLVideoElement | null>,
  { enabled, withPose }: UseFaceLandmarksOptions,
): UseFaceLandmarks {
  const [status, setStatus] = useState<TrackerStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const snapshotRef = useRef<TrackingSnapshot>({
    face: null,
    shoulders: null,
    videoWidth: 0,
    videoHeight: 0,
    timestamp: 0,
  });

  useEffect(() => {
    const video = videoRef.current as VideoWithFrameCallback | null;
    if (!enabled || !video) return;

    const snap = snapshotRef.current;
    let disposed = false;
    let ready = false;
    let busy = false;
    let frameHandle = 0;
    let lastTimestamp = 0;

    const handleMessage = (msg: TrackerResponse): void => {
      if (disposed) return;
      if (msg.type === "ready") {
        ready = true;
        setStatus("ready");
      } else if (msg.type === "error") {
        setStatus("error");
        setError(msg.message);
      } else {
        busy = false;
        snap.face = msg.face;
        snap.shoulders = msg.shoulders;
        snap.videoWidth = video.videoWidth;
        snap.videoHeight = video.videoHeight;
        snap.timestamp = msg.timestamp;
      }
    };

    setStatus("loading");
    setError(null);
    const bridge = createTrackerBridge(withPose, handleMessage);

    const pump = async (): Promise<void> => {
      if (disposed) return;
      if (ready && !busy && video.readyState >= 2 && video.videoWidth > 0) {
        busy = true;
        try {
          const frame = await createImageBitmap(video);
          if (disposed) {
            frame.close();
            return;
          }
          // MediaPipe requires strictly increasing timestamps.
          lastTimestamp = Math.max(performance.now(), lastTimestamp + 1);
          bridge.detect(frame, lastTimestamp);
        } catch {
          busy = false;
        }
      }
      schedule();
    };

    const schedule = (): void => {
      if (disposed) return;
      frameHandle = video.requestVideoFrameCallback
        ? video.requestVideoFrameCallback(() => void pump())
        : requestAnimationFrame(() => void pump());
    };

    schedule();

    return () => {
      disposed = true;
      if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameHandle);
      else cancelAnimationFrame(frameHandle);
      bridge.dispose();
      snap.face = null;
      snap.shoulders = null;
    };
  }, [enabled, withPose, videoRef]);

  return { status, error, snapshotRef };
}
