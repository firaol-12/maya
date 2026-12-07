import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { isGlb } from "@/lib/file-signature";
import { fileExtension } from "@/lib/upload-rules";

/** Same decoder drei's `useGLTF` uses, so anything that passes here also renders in the viewer. */
const DRACO_DECODER_URL = "https://www.gstatic.com/draco/versioned/decoders/1.5.5/";

export interface GlbCheck {
  ok: boolean;
  error?: string;
  meshCount?: number;
}

const READ_ERROR = "The model could not be read. Export it again as .glb and retry.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** A .gltf file is uploaded on its own, so its buffers and textures must be embedded as data URIs. */
function linksExternalFiles(json: Record<string, unknown>): boolean {
  return ["buffers", "images"].some((key) => {
    const items = json[key];
    return Array.isArray(items) && items.some((item) => isRecord(item) && typeof item.uri === "string" && !item.uri.startsWith("data:"));
  });
}

/**
 * Fully parses a .glb or .gltf in the browser and checks that it contains at least one mesh.
 * The type is decided by the file extension and confirmed by the content.
 */
export async function validateModel(file: File): Promise<GlbCheck> {
  const ext = fileExtension(file.name);
  let data: ArrayBuffer | string;

  if (ext === "gltf") {
    const text = await file.text();
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return { ok: false, error: "This .gltf file is not valid glTF JSON." };
    }
    const version = isRecord(json) && isRecord(json.asset) ? json.asset.version : undefined;
    if (!isRecord(json) || typeof version !== "string" || !version.startsWith("2.")) {
      return { ok: false, error: "The 3D model must be glTF 2.0." };
    }
    if (linksExternalFiles(json)) {
      return {
        ok: false,
        error: "This .gltf links to separate .bin or texture files. Upload a .glb, or export .gltf with embedded data.",
      };
    }
    data = text;
  } else {
    data = await file.arrayBuffer();
    if (!isGlb(new Uint8Array(data, 0, Math.min(12, data.byteLength)))) {
      return { ok: false, error: "This is not a binary glTF 2.0 (.glb) file." };
    }
  }

  const draco = new DRACOLoader().setDecoderPath(DRACO_DECODER_URL);
  const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  try {
    const gltf = await loader.parseAsync(data, "");
    let meshCount = 0;
    gltf.scene.traverse((o) => {
      if ((o as { isMesh?: boolean }).isMesh) meshCount += 1;
    });
    if (meshCount === 0) return { ok: false, error: "The model has no visible 3D geometry." };
    return { ok: true, meshCount };
  } catch {
    return { ok: false, error: READ_ERROR };
  } finally {
    draco.dispose();
  }
}
