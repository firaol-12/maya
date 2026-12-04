"use client";
import React, { Suspense, useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { ProductModel } from "@/components/product/ProductModel";
import {
  HEAD_OCCLUDER,
  NECK_OCCLUDER,
  TRACKING_LOST_AFTER_MS,
  TRYON_PLACEMENT,
  TRYON_PLACEMENT_OVERRIDES,
} from "@/constants/tryon";
import { localBounds } from "@/lib/three/helpers";
import {
  PoseSmoother,
  computeHeadPose,
  computeNeckPose,
  createAnchorPose,
  getCoverTransform,
} from "@/lib/tryon/anchors";
import { resolveProductType } from "@/lib/product-type";
import type { Product } from "@/types/product";
import type { TrackingSnapshot, TryOnAdjustments, TryOnPlacement } from "@/types/tryon";

function resolvePlacement(product: Product): TryOnPlacement {
  return { ...TRYON_PLACEMENT[resolveProductType(product)], ...TRYON_PLACEMENT_OVERRIDES[product.category] };
}

interface FittedModelProps {
  product: Product;
  placement: TryOnPlacement;
  /** -1 mirrors the placement to the other side (left earring). */
  side?: 1 | -1;
  /** User rotation [x, y, z] in radians, applied around the product's own pivot. */
  userRotation: [number, number, number];
  onReady: () => void;
}

/** Scales the model to the placement width and pins the chosen bounding-box point to the placement position. */
function FittedModel({ product, placement, side = 1, userRotation, onReady }: FittedModelProps): React.JSX.Element {
  const fit = useRef<THREE.Group>(null);
  const content = useRef<THREE.Group>(null);
  const measured = useRef(false);
  const box = useMemo(() => new THREE.Box3(), []);

  useFrame(() => {
    if (measured.current || !fit.current || !content.current) return;
    localBounds(content.current, box);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const anchor = center.clone();
    if (placement.anchor === "front") anchor.z = box.max.z;
    else if (placement.anchor === "bottom") anchor.y = box.min.y;
    else if (placement.anchor === "top") anchor.y = box.max.y;
    const scale = placement.width / (size.x || 1);
    fit.current.scale.setScalar(scale);
    fit.current.position.copy(anchor.multiplyScalar(-scale));
    content.current.visible = true;
    measured.current = true;
    onReady();
  });

  const [px, py, pz] = placement.position;
  const [rx, ry, rz] = placement.rotation;
  const [ux, uy, uz] = userRotation;
  // y and z are mirrored on the left side so a pair of earrings rotates symmetrically.
  return (
    <group position={[px * side, py, pz]} rotation={[rx, ry * side, rz * side]}>
      <group rotation={[ux, uy * side, uz * side]}>
        <group ref={fit}>
          <group ref={content} visible={false}>
            <ProductModel product={product} single />
          </group>
        </group>
      </group>
    </group>
  );
}

function Occluder({ frame }: { frame: TryOnPlacement["frame"] }): React.JSX.Element {
  // Writes depth only, so product parts behind the head or neck are hidden but the video shows through.
  const material = <meshBasicMaterial colorWrite={false} />;
  if (frame === "neck") {
    return (
      <mesh position={[...NECK_OCCLUDER.position]} renderOrder={-1}>
        <cylinderGeometry args={[NECK_OCCLUDER.radius, NECK_OCCLUDER.radius, NECK_OCCLUDER.height, 32]} />
        {material}
      </mesh>
    );
  }
  return (
    <mesh position={[...HEAD_OCCLUDER.position]} scale={[...HEAD_OCCLUDER.radii]} renderOrder={-1}>
      <sphereGeometry args={[1, 32, 24]} />
      {material}
    </mesh>
  );
}

interface TrackedRigProps {
  product: Product;
  snapshotRef: RefObject<TrackingSnapshot>;
  adjustments: TryOnAdjustments;
  hidden: boolean;
  unitRef: RefObject<number>;
  onModelReady: () => void;
  onTrackingChange: (tracking: boolean) => void;
}

function TrackedRig({
  product,
  snapshotRef,
  adjustments,
  hidden,
  unitRef,
  onModelReady,
  onTrackingChange,
}: TrackedRigProps): React.JSX.Element {
  const placement = useMemo(() => resolvePlacement(product), [product]);
  const isEarrings = resolveProductType(product) === "earrings";
  const anchor = useRef<THREE.Group>(null);
  const adjust = useRef<THREE.Group>(null);
  const tracking = useRef(false);
  const state = useMemo(
    () => ({
      rawHead: createAnchorPose(),
      head: createAnchorPose(),
      rawNeck: createAnchorPose(),
      neck: createAnchorPose(),
      headSmoother: new PoseSmoother(),
      neckSmoother: new PoseSmoother(),
    }),
    [],
  );

  useFrame(({ size }, delta) => {
    const group = anchor.current;
    if (!group || !adjust.current) return;
    const snap = snapshotRef.current;
    const fresh =
      snap.face !== null && snap.videoWidth > 0 && performance.now() - snap.timestamp < TRACKING_LOST_AFTER_MS;

    if (fresh !== tracking.current) {
      tracking.current = fresh;
      onTrackingChange(fresh);
      if (!fresh) {
        state.headSmoother.reset();
        state.neckSmoother.reset();
      }
    }
    if (!fresh || !snap.face) {
      group.visible = false;
      return;
    }

    const cover = getCoverTransform(size.width, size.height, snap.videoWidth, snap.videoHeight);
    computeHeadPose(snap.face, cover, state.rawHead);
    const head = state.headSmoother.apply(state.rawHead, delta, state.head);
    let pose = head;
    if (placement.frame === "neck") {
      computeNeckPose(snap.face, snap.shoulders, state.rawHead, cover, state.rawNeck);
      pose = state.neckSmoother.apply(state.rawNeck, delta, state.neck);
    }

    unitRef.current = pose.unit;
    group.position.set(
      pose.position.x + adjustments.offsetX * pose.unit,
      pose.position.y + adjustments.offsetY * pose.unit,
      0,
    );
    group.quaternion.copy(pose.quaternion);
    group.scale.setScalar(pose.unit);
    adjust.current.scale.setScalar(adjustments.scale);
    group.visible = !hidden;
  });

  const userRotation: [number, number, number] = [
    adjustments.rotationX,
    adjustments.rotationY,
    adjustments.rotationZ,
  ];
  return (
    <group ref={anchor} visible={false}>
      <group ref={adjust}>
        <Occluder frame={placement.frame} />
        <Suspense fallback={null}>
          <FittedModel product={product} placement={placement} userRotation={userRotation} onReady={onModelReady} />
          {isEarrings && (
            <FittedModel
              product={product}
              placement={placement}
              side={-1}
              userRotation={userRotation}
              onReady={onModelReady}
            />
          )}
        </Suspense>
      </group>
    </group>
  );
}

interface TryOnSceneProps extends Omit<TrackedRigProps, "unitRef"> {
  unitRef: RefObject<number>;
  onCanvas: (canvas: HTMLCanvasElement | null) => void;
}

/** Transparent 3D layer drawn over the mirrored webcam video. 1 world unit = 1 CSS pixel. */
export default function TryOnScene({ onCanvas, ...rig }: TryOnSceneProps): React.JSX.Element {
  useEffect(() => () => onCanvas(null), [onCanvas]);
  return (
    <Canvas
      orthographic
      dpr={[1, 2]}
      camera={{ position: [0, 0, 1000], zoom: 1, near: 0.1, far: 5000 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => onCanvas(gl.domElement)}
      className="pointer-events-none"
    >
      <ambientLight intensity={0.8} />
      <directionalLight position={[200, 400, 800]} intensity={1.6} />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={3} position={[0, 4, 4]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={2} position={[-5, 1, -2]} scale={[3, 6, 1]} />
        <Lightformer form="rect" intensity={2} position={[5, 1, -2]} scale={[3, 6, 1]} />
      </Environment>
      <TrackedRig {...rig} />
    </Canvas>
  );
}
