import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { isGlb } from "@/lib/file-signature";

/** Same decoder drei's `useGLTF` uses, so anything that passes here also renders in the viewer. */
const DRACO_DECODER_URL = "https://www.gstatic.com/draco/versioned/decoders/1.5.5/";

export interface GlbCheck {
  ok: boolean;
  error?: string;
  meshCount?: number;
}

/** Fully parses a .glb in the browser and checks that it contains at least one mesh. */
export async function validateGlb(file: File): Promise<GlbCheck> {
  const buffer = await file.arrayBuffer();
  if (!isGlb(new Uint8Array(buffer, 0, Math.min(12, buffer.byteLength)))) {
    return { ok: false, error: "This is not a binary glTF 2.0 (.glb) file." };
  }
  const draco = new DRACOLoader().setDecoderPath(DRACO_DECODER_URL);
  const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  try {
    const gltf = await loader.parseAsync(buffer, "");
    let meshCount = 0;
    gltf.scene.traverse((o) => {
      if ((o as { isMesh?: boolean }).isMesh) meshCount += 1;
    });
    if (meshCount === 0) return { ok: false, error: "The model has no visible 3D geometry." };
    return { ok: true, meshCount };
  } catch {
    return { ok: false, error: "The model could not be read. Export it again as .glb and retry." };
  } finally {
    draco.dispose();
  }
}
