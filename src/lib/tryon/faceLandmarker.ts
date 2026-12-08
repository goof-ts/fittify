import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

const LOCAL_MODEL = "/models/face_landmarker.task";
const CDN_MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const WASM_LOCAL = "/mediapipe/wasm";
const WASM_CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";

let instance: Promise<FaceLandmarker> | null = null;

async function exists(url: string) {
  try {
    const r = await fetch(url, { method: "HEAD" });
    const type = r.headers.get("content-type") ?? "";
    return r.ok && !type.includes("text/html");
  } catch {
    return false;
  }
}

async function create(): Promise<FaceLandmarker> {
  const wasmBase = (await exists(`${WASM_LOCAL}/vision_wasm_internal.wasm`)) ? WASM_LOCAL : WASM_CDN;
  const fileset = await FilesetResolver.forVisionTasks(wasmBase);
  const modelAssetPath = (await exists(LOCAL_MODEL)) ? LOCAL_MODEL : CDN_MODEL;

  const make = (delegate: "GPU" | "CPU") =>
    FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath, delegate },
      runningMode: "VIDEO",
      numFaces: 2, // phát hiện thêm người thứ 2 để cảnh báo, vẫn chỉ gắn kính cho mặt chính
      outputFacialTransformationMatrixes: true,
      outputFaceBlendshapes: false,
    });

  try {
    return await make("GPU");
  } catch {
    return await make("CPU");
  }
}

/** Dùng chung 1 instance cho cả webcam và ảnh tải lên (xử lý hoàn toàn trên trình duyệt). */
export function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (!instance) {
    instance = create().catch((e) => {
      instance = null; // cho phép thử lại
      throw e;
    });
  }
  return instance;
}
