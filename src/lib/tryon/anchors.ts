import * as THREE from "three";
import { FACE_POINTS } from "@/constants/tryon";
import { OneEuroFilter } from "@/lib/tryon/one-euro";

/**
 * World space of the try-on canvas: an orthographic camera where 1 unit = 1 CSS pixel,
 * origin at the center, y up, z toward the viewer. The video is shown mirrored (selfie view).
 */

/** How the video is scaled and cropped by `object-cover` inside the stage. */
export interface CoverTransform {
  stageWidth: number;
  stageHeight: number;
  drawWidth: number;
  drawHeight: number;
  offsetX: number;
  offsetY: number;
}

export function getCoverTransform(
  stageWidth: number,
  stageHeight: number,
  videoWidth: number,
  videoHeight: number,
): CoverTransform {
  const scale = Math.max(stageWidth / videoWidth, stageHeight / videoHeight);
  const drawWidth = videoWidth * scale;
  const drawHeight = videoHeight * scale;
  return {
    stageWidth,
    stageHeight,
    drawWidth,
    drawHeight,
    offsetX: (stageWidth - drawWidth) / 2,
    offsetY: (stageHeight - drawHeight) / 2,
  };
}

/** Maps a normalized landmark to mirrored world space. z is in the same scale as x. */
export function landmarkToWorld(
  x: number,
  y: number,
  z: number,
  cover: CoverTransform,
  out: THREE.Vector3,
): THREE.Vector3 {
  const screenX = cover.stageWidth - (cover.offsetX + x * cover.drawWidth);
  const screenY = cover.offsetY + y * cover.drawHeight;
  return out.set(screenX - cover.stageWidth / 2, cover.stageHeight / 2 - screenY, -z * cover.drawWidth);
}

function facePoint(face: Float32Array, index: number, cover: CoverTransform, out: THREE.Vector3): THREE.Vector3 {
  return landmarkToWorld(face[index * 3], face[index * 3 + 1], face[index * 3 + 2], cover, out);
}

export interface AnchorPose {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  /** Face width in pixels. Every placement is expressed in face widths, so items scale with distance. */
  unit: number;
}

const tmp = {
  right: new THREE.Vector3(),
  left: new THREE.Vector3(),
  top: new THREE.Vector3(),
  chin: new THREE.Vector3(),
  x: new THREE.Vector3(),
  y: new THREE.Vector3(),
  z: new THREE.Vector3(),
  basis: new THREE.Matrix4(),
  a: new THREE.Vector3(),
  b: new THREE.Vector3(),
};

/**
 * Head frame from the face mesh: origin at the nose bridge, +x toward the screen right,
 * +y toward the forehead, +z out of the face.
 */
export function computeHeadPose(face: Float32Array, cover: CoverTransform, out: AnchorPose): AnchorPose {
  const { right, left, top, chin, x, y, z, basis } = tmp;
  facePoint(face, FACE_POINTS.rightCheek, cover, right);
  facePoint(face, FACE_POINTS.leftCheek, cover, left);
  facePoint(face, FACE_POINTS.foreheadTop, cover, top);
  facePoint(face, FACE_POINTS.chin, cover, chin);
  facePoint(face, FACE_POINTS.noseBridge, cover, out.position);
  out.position.z = 0;

  // The mirrored view puts the subject's right cheek on the screen right.
  x.subVectors(right, left);
  out.unit = x.length();
  x.normalize();
  y.subVectors(top, chin);
  y.addScaledVector(x, -y.dot(x)).normalize();
  z.crossVectors(x, y).normalize();
  basis.makeBasis(x, y, z);
  out.quaternion.setFromRotationMatrix(basis);
  return out;
}

/**
 * Neck frame for necklaces: between the chin and the shoulder line, tilted with the shoulders.
 * Falls back to a point under the chin when the shoulders are not visible.
 */
export function computeNeckPose(
  face: Float32Array,
  shoulders: Float32Array | null,
  head: AnchorPose,
  cover: CoverTransform,
  out: AnchorPose,
): AnchorPose {
  const { chin, a, b } = tmp;
  facePoint(face, FACE_POINTS.chin, cover, chin);
  chin.z = 0;
  out.unit = head.unit;
  const visible = shoulders !== null && shoulders[2] > 0.5 && shoulders[5] > 0.5;
  if (visible) {
    // Pose index 11 is the subject's left shoulder, which the mirrored view puts on the screen left.
    landmarkToWorld(shoulders[0], shoulders[1], 0, cover, a);
    landmarkToWorld(shoulders[3], shoulders[4], 0, cover, b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    out.position.lerpVectors(chin, mid, 0.2);
    out.position.z = 0;
    const roll = Math.atan2(b.y - a.y, b.x - a.x);
    out.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll);
  } else {
    const down = new THREE.Vector3(0, -1, 0).applyQuaternion(head.quaternion);
    down.z = 0;
    out.position.copy(chin).addScaledVector(down.normalize(), head.unit * 0.45);
    const roll = new THREE.Euler().setFromQuaternion(head.quaternion, "ZYX").z;
    out.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll);
  }
  return out;
}

export function createAnchorPose(): AnchorPose {
  return { position: new THREE.Vector3(), quaternion: new THREE.Quaternion(), unit: 0 };
}

/** Smooths an anchor pose over time to remove landmark jitter. */
export class PoseSmoother {
  private readonly fx = new OneEuroFilter(1.2, 0.008);
  private readonly fy = new OneEuroFilter(1.2, 0.008);
  private readonly fUnit = new OneEuroFilter(0.8, 0.004);
  private readonly rotation = new THREE.Quaternion();
  private primed = false;

  apply(target: AnchorPose, dt: number, out: AnchorPose): AnchorPose {
    out.position.set(this.fx.filter(target.position.x, dt), this.fy.filter(target.position.y, dt), 0);
    out.unit = this.fUnit.filter(target.unit, dt);
    if (!this.primed) {
      this.rotation.copy(target.quaternion);
      this.primed = true;
    } else {
      this.rotation.slerp(target.quaternion, 1 - Math.exp(-dt * 18));
    }
    out.quaternion.copy(this.rotation);
    return out;
  }

  reset(): void {
    this.fx.reset();
    this.fy.reset();
    this.fUnit.reset();
    this.primed = false;
  }
}
