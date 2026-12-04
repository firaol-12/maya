"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useCamera } from "@/hooks/use-camera";
import { useFaceLandmarks } from "@/hooks/use-face-landmarks";
import { TryOnToolbar } from "@/components/tryon/TryOnToolbar";
import { MayaLoader } from "@/components/ui/MayaLoader";
import { ADJUST_LIMITS, DEFAULT_ADJUSTMENTS } from "@/constants/tryon";
import { getCoverTransform } from "@/lib/tryon/anchors";
import { resolveProductType } from "@/lib/product-type";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/product";
import type { TryOnAdjustments } from "@/types/tryon";

const TryOnScene = dynamic(() => import("@/components/tryon/TryOnScene"), { ssr: false });

interface TryOnModalProps {
  product: Product;
  onClose: () => void;
}

const CAMERA_ERROR: Record<"denied" | "unavailable", string> = {
  denied: "Camera access was blocked. Allow it in your browser settings to try this on.",
  unavailable: "No camera was found, or this browser can't open it. You can still use the 3D viewer.",
};

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/** Webcam try-on: MediaPipe tracks the face (and shoulders for necklaces) and a 3D model follows it. */
export function TryOnModal({ product, onClose }: TryOnModalProps): React.JSX.Element {
  const type = resolveProductType(product);
  const { videoRef, status: cameraStatus } = useCamera();
  const tracker = useFaceLandmarks(videoRef, { enabled: cameraStatus === "ready", withPose: type === "necklace" });

  const [modelReady, setModelReady] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [adjustments, setAdjustments] = useState<TryOnAdjustments>(DEFAULT_ADJUSTMENTS);
  const [hidden, setHidden] = useState(false);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const unitRef = useRef(0);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef(0);

  // The product is on screen once its model is built and a face is tracked. From then on the loader stays hidden.
  if (modelReady && tracking && !placed) setPlaced(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleModelReady = useCallback((): void => setModelReady(true), []);
  const handleTrackingChange = useCallback((value: boolean): void => setTracking(value), []);

  const cameraError = cameraStatus === "denied" || cameraStatus === "unavailable" ? CAMERA_ERROR[cameraStatus] : null;
  const trackerError = tracker.status === "error" ? "Face tracking could not start on this device." : null;
  const error = cameraError ?? trackerError;

  let loaderLabel = "Opening your camera…";
  if (cameraStatus === "ready") {
    if (tracker.status !== "ready") loaderLabel = "Loading face tracking…";
    else if (!modelReady) loaderLabel = `Preparing ${product.name}…`;
    else loaderLabel = type === "necklace" ? "Finding you… show your face and shoulders" : "Finding your face… look at the camera";
  }
  const loaderVisible = !error && !placed;
  const toolsEnabled = placed && !error;

  // Drag to move, wheel or pinch to resize.
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>): void => {
    if (!toolsEnabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pinchDistance.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>): void => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !toolsEnabled) return;
    const next = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, next);
    const unit = unitRef.current;
    if (unit <= 0) return;

    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance.current > 0) {
        const ratio = distance / pinchDistance.current;
        setAdjustments((adj) => ({
          ...adj,
          scale: clamp(adj.scale * ratio, ADJUST_LIMITS.scale.min, ADJUST_LIMITS.scale.max),
        }));
      }
      pinchDistance.current = distance;
      return;
    }

    const { min, max } = ADJUST_LIMITS.offset;
    setAdjustments((adj) => ({
      ...adj,
      offsetX: clamp(adj.offsetX + (next.x - prev.x) / unit, min, max),
      offsetY: clamp(adj.offsetY - (next.y - prev.y) / unit, min, max),
    }));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>): void => {
    pointers.current.delete(e.pointerId);
    pinchDistance.current = 0;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>): void => {
    if (!toolsEnabled) return;
    const factor = e.deltaY < 0 ? 1.05 : 1 / 1.05;
    setAdjustments((adj) => ({
      ...adj,
      scale: clamp(adj.scale * factor, ADJUST_LIMITS.scale.min, ADJUST_LIMITS.scale.max),
    }));
  };

  // Saves the mirrored camera frame plus the product as a PNG on this device. Nothing is uploaded.
  const handleSnapshot = (): void => {
    const video = videoRef.current;
    if (!video || !canvas) return;
    const width = canvas.width;
    const height = canvas.height;
    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    const cover = getCoverTransform(width, height, video.videoWidth, video.videoHeight);
    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, cover.offsetX, cover.offsetY, cover.drawWidth, cover.drawHeight);
    ctx.restore();
    ctx.drawImage(canvas, 0, 0, width, height);
    out.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `maya-${product.slug}.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Virtual try-on: ${product.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/80 p-2 sm:p-4"
    >
      <div className="relative flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-[1.5rem] bg-card text-card-foreground shadow-xl">
        <div className="flex items-center justify-between px-5 py-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-500">Virtual try-on</p>
            <h2 className="text-base font-bold text-foreground">{product.name}</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border-2 border-brand-500 px-4 py-1.5 text-sm font-semibold text-brand-500 hover:bg-secondary"
          >
            Close
          </button>
        </div>

        <div
          className={cn(
            "relative aspect-[3/4] max-h-[60vh] w-full touch-none overflow-hidden bg-brand-50 select-none sm:aspect-[4/3]",
            toolsEnabled && "cursor-grab active:cursor-grabbing",
          )}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
        >
          <video
            ref={videoRef}
            muted
            playsInline
            className={cn("h-full w-full -scale-x-100 object-cover", cameraStatus !== "ready" && "invisible")}
          />
          {cameraStatus === "ready" && tracker.status === "ready" && (
            <div className="absolute inset-0">
              <TryOnScene
                product={product}
                snapshotRef={tracker.snapshotRef}
                adjustments={adjustments}
                hidden={hidden}
                unitRef={unitRef}
                onModelReady={handleModelReady}
                onTrackingChange={handleTrackingChange}
                onCanvas={setCanvas}
              />
            </div>
          )}

          {placed && !tracking && !error && (
            <p className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-white/90 px-4 py-1.5 text-xs font-semibold text-brand-600 shadow-sm">
              {type === "necklace" ? "Keep your face and shoulders in view" : "Face not found. Look at the camera"}
            </p>
          )}
          {placed && tracking && (
            <p className="pointer-events-none absolute bottom-3 left-1/2 w-max max-w-[90%] -translate-x-1/2 rounded-full bg-white/90 px-4 py-1.5 text-xs font-medium text-brand-600 shadow-sm">
              Drag to move · Scroll or pinch to resize
            </p>
          )}

          {error && (
            <p className="absolute inset-0 flex items-center justify-center p-8 text-center text-sm text-muted-foreground">
              {error}
            </p>
          )}
          <MayaLoader visible={loaderVisible} label={loaderLabel} />
        </div>

        <TryOnToolbar
          adjustments={adjustments}
          onChange={setAdjustments}
          onReset={() => setAdjustments(DEFAULT_ADJUSTMENTS)}
          hidden={hidden}
          onToggleHidden={() => setHidden((v) => !v)}
          onSnapshot={handleSnapshot}
          disabled={!toolsEnabled}
        />
        <p className="px-5 pb-3 text-xs text-muted-foreground">
          Face tracking runs in this browser. Your camera feed is never recorded or uploaded.
        </p>
      </div>
    </div>
  );
}
