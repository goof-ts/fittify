// Chạy tự động sau `npm install`:
// 1) Sao chép WASM của MediaPipe từ node_modules -> public/mediapipe/wasm (để chạy tại chỗ, không phụ thuộc CDN)
// 2) Thử tải model face_landmarker.task -> public/models (không bắt buộc; nếu lỗi, app sẽ tải từ Google lúc chạy)
import { cpSync, existsSync, mkdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const wasmSrc = join(root, "node_modules", "@mediapipe", "tasks-vision", "wasm");
const wasmDst = join(root, "public", "mediapipe", "wasm");

if (existsSync(wasmSrc)) {
  mkdirSync(wasmDst, { recursive: true });
  cpSync(wasmSrc, wasmDst, { recursive: true });
  console.log("[setup-assets] Đã sao chép MediaPipe WASM ->", wasmDst);
} else {
  console.log("[setup-assets] Chưa thấy @mediapipe/tasks-vision (bỏ qua WASM).");
}

const modelDst = join(root, "public", "models", "face_landmarker.task");
const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

if (existsSync(modelDst) && statSync(modelDst).size > 1_000_000) {
  console.log("[setup-assets] Model face_landmarker.task đã có sẵn.");
} else {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 60_000);
    const res = await fetch(MODEL_URL, { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) throw new Error("HTTP " + res.status);
    writeFileSync(modelDst, Buffer.from(await res.arrayBuffer()));
    console.log("[setup-assets] Đã tải face_landmarker.task ->", modelDst);
  } catch (e) {
    console.log(
      "[setup-assets] Không tải được face_landmarker.task (" + e.message + "). " +
        "App sẽ tự tải từ Google khi chạy, hoặc bạn tải tay vào public/models/ (xem README)."
    );
  }
}
