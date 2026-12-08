"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FaceLandmarker } from "@mediapipe/tasks-vision";
import { Calibration, PRODUCTS, Product, getProduct, formatVND } from "@/data/products";
import { TryOnEngine } from "@/lib/tryon/engine";
import { getFaceLandmarker } from "@/lib/tryon/faceLandmarker";
import { estimatePose, FacePose, PoseSmoother, pickMainFace } from "@/lib/tryon/pose";
import { useCart } from "./CartProvider";

type Mode = "idle" | "camera" | "image";
type FaceState = "idle" | "searching" | "tracking" | "multi" | "lost" | "none-in-image";
type AiState = "loading" | "ready" | "error";
type ModelState = "loading" | "ready" | "error";

const CAL_KEY = "fittify:calibration:v1";
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

const SLIDERS: { key: keyof Calibration; label: string; min: number; max: number; step: number; unit: string; digits: number }[] = [
  { key: "scale", label: "Kích thước (Scale)", min: 0.7, max: 1.4, step: 0.01, unit: "×", digits: 2 },
  { key: "posX", label: "Vị trí X (ngang)", min: -30, max: 30, step: 0.5, unit: " mm", digits: 1 },
  { key: "posY", label: "Vị trí Y (lên/xuống)", min: -30, max: 30, step: 0.5, unit: " mm", digits: 1 },
  { key: "posZ", label: "Vị trí Z (sâu)", min: -30, max: 30, step: 0.5, unit: " mm", digits: 1 },
  { key: "rotX", label: "Xoay X (cúi/ngẩng)", min: -30, max: 30, step: 0.5, unit: "°", digits: 1 },
  { key: "rotY", label: "Xoay Y (trái/phải)", min: -30, max: 30, step: 0.5, unit: "°", digits: 1 },
  { key: "rotZ", label: "Xoay Z (nghiêng)", min: -30, max: 30, step: 0.5, unit: "°", digits: 1 },
  { key: "width", label: "Chiều rộng gọng", min: 0.85, max: 1.2, step: 0.005, unit: "×", digits: 3 },
];

function cameraErrorMessage(e: unknown): string {
  const name = (e as DOMException)?.name;
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Bạn đã từ chối quyền camera. Hãy bấm biểu tượng ổ khoá cạnh thanh địa chỉ → cho phép Camera → tải lại trang. Hoặc dùng “Tải ảnh lên”.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "Không tìm thấy webcam trên thiết bị. Hãy kết nối camera hoặc dùng “Tải ảnh lên”.";
    case "NotReadableError":
    case "AbortError":
      return "Camera đang được ứng dụng khác sử dụng (Zoom, Meet…). Hãy tắt ứng dụng đó rồi thử lại.";
    default:
      if (typeof navigator !== "undefined" && !navigator.mediaDevices?.getUserMedia)
        return "Trình duyệt không hỗ trợ camera hoặc trang chưa chạy qua HTTPS/localhost. Hãy dùng “Tải ảnh lên”.";
      return "Không thể bật camera: " + ((e as Error)?.message ?? "lỗi không xác định");
  }
}

export default function TryOnStudio({ initialId }: { initialId?: string }) {
  const cart = useCart();
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const photoRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<TryOnEngine | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const smootherRef = useRef(new PoseSmoother());
  const lastPoseRef = useRef<FacePose | null>(null);
  const modeRef = useRef<Mode>("idle");
  const activeRef = useRef<string>("");
  const lostRef = useRef(0);
  const faceStateRef = useRef<FaceState>("idle");
  const perfRef = useRef({ samples: 0, total: 0, skip: false });

  const startId = getProduct(initialId ?? "")?.id ?? PRODUCTS[0].id;
  const [activeId, setActiveId] = useState(startId);
  const [mode, setMode] = useState<Mode>("idle");
  const [faceState, setFaceState] = useState<FaceState>("idle");
  const [ai, setAi] = useState<AiState>("loading");
  const [aiError, setAiError] = useState("");
  const [models, setModels] = useState<Record<string, { s: ModelState; msg?: string }>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lowPerf, setLowPerf] = useState(false);
  const [src, setSrc] = useState({ w: 1280, h: 720 });
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [shot, setShot] = useState<string | null>(null);
  const [debugHead, setDebugHead] = useState(false);
  const [showCal, setShowCal] = useState(true);
  const [cals, setCals] = useState<Record<string, Calibration>>(() =>
    Object.fromEntries(PRODUCTS.map((p) => [p.id, { ...p.calibration }])),
  );
  const [copied, setCopied] = useState(false);

  const active = useMemo(() => getProduct(activeId) as Product, [activeId]);
  const mirror = mode === "camera";

  const setFace = useCallback((s: FaceState) => {
    if (faceStateRef.current !== s) {
      faceStateRef.current = s;
      setFaceState(s);
    }
  }, []);

  /* ---------- Khởi tạo engine + nạp 4 mô hình + AI ---------- */
  useEffect(() => {
    const engine = new TryOnEngine(glRef.current!);
    engineRef.current = engine;
    activeRef.current = startId;
    // Móc debug cho kiểm thử tự động (chỉ khi URL có ?debug)
    if (new URLSearchParams(location.search).has("debug")) (window as unknown as { __fittify?: unknown }).__fittify = { engine };

    // khôi phục hiệu chỉnh đã lưu
    try {
      const saved = JSON.parse(localStorage.getItem(CAL_KEY) ?? "null") as Record<string, Calibration> | null;
      if (saved) {
        const merged = Object.fromEntries(PRODUCTS.map((p) => [p.id, { ...p.calibration, ...(saved[p.id] ?? {}) }]));
        setCals(merged);
        PRODUCTS.forEach((p) => engine.setCalibration(p.id, merged[p.id]));
      }
    } catch {}

    // nạp mẫu đang chọn trước, các mẫu còn lại nạp nền (mỗi mẫu chỉ tải 1 lần)
    const order = [startId, ...PRODUCTS.map((p) => p.id).filter((id) => id !== startId)];
    (async () => {
      for (const id of order) {
        const p = getProduct(id)!;
        setModels((m) => ({ ...m, [id]: { s: "loading" } }));
        try {
          await engine.ensureLoaded(p);
          if (id === activeRef.current) { engine.setActive(id); if (lastPoseRef.current) engine.setPose(lastPoseRef.current); }
          setModels((m) => ({ ...m, [id]: { s: "ready" } }));
          if (modeRef.current === "image") engine.render();
        } catch (e) {
          setModels((m) => ({ ...m, [id]: { s: "error", msg: (e as Error).message } }));
        }
      }
    })();

    getFaceLandmarker()
      .then((lm) => { landmarkerRef.current = lm; setAi("ready"); })
      .catch((e) => { setAi("error"); setAiError((e as Error).message ?? String(e)); });

    return () => {
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      engine.dispose();
      engineRef.current = null;
    };
  }, [startId]);

  /* ---------- Kích thước khung hiển thị ---------- */
  useEffect(() => {
    const el = boxRef.current!;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setBox({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const stage = useMemo(() => {
    const ar = src.w / src.h;
    if (!box.w || !box.h) return { w: 0, h: 0 };
    let w = box.w, h = w / ar;
    if (h > box.h) { h = box.h; w = h * ar; }
    return { w: Math.floor(w), h: Math.floor(h) };
  }, [box, src]);

  useEffect(() => {
    const e = engineRef.current;
    if (!e || !stage.w) return;
    e.setSourceSize(src.w, src.h);
    e.setDisplaySize(stage.w, stage.h, lowPerf ? 1 : undefined);
    e.render();
  }, [stage, src, lowPerf]);

  /* ---------- Vòng lặp theo dõi khuôn mặt (webcam) ---------- */
  const startLoop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    let lastTime = -1;
    let frame = 0;
    const loop = () => {
      rafRef.current = requestAnimationFrame(loop);
      const engine = engineRef.current;
      const video = videoRef.current;
      const lm = landmarkerRef.current;
      if (!engine) return;
      if (modeRef.current === "camera" && video && lm && video.readyState >= 2 && video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        const perf = perfRef.current;
        if (!(perf.skip && frame++ % 2 === 1)) {
          const t0 = performance.now();
          try {
            const res = lm.detectForVideo(video, t0);
            const dt = performance.now() - t0;
            perf.samples++; perf.total += dt;
            if (perf.samples === 40) {
              if (perf.total / 40 > 45 && !perf.skip) { perf.skip = true; setLowPerf(true); }
              perf.samples = 0; perf.total = 0;
            }
            if (res.faceLandmarks.length) {
              lostRef.current = 0;
              const i = pickMainFace(res.faceLandmarks);
              const raw = estimatePose(res.faceLandmarks[i], res.facialTransformationMatrixes?.[i]?.data, video.videoWidth, video.videoHeight);
              const pose = smootherRef.current.apply(raw, t0);
              lastPoseRef.current = pose;
              engine.setPose(pose);
              setFace(res.faceLandmarks.length > 1 ? "multi" : "tracking");
            } else if (++lostRef.current > 8) {
              smootherRef.current.reset();
              lastPoseRef.current = null;
              engine.setPose(null);
              setFace("lost");
            }
          } catch { /* bỏ qua khung lỗi lẻ */ }
        }
      }
      engine.render();
    };
    loop();
  }, [setFace]);

  // khi AI sẵn sàng sau khi camera đã bật
  useEffect(() => {
    if (ai === "ready" && modeRef.current === "camera") setFace("searching");
  }, [ai, setFace]);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const v = videoRef.current;
    if (v) { v.pause(); v.srcObject = null; }
  }, []);

  /* ---------- Bật camera ---------- */
  const startCamera = useCallback(async () => {
    setError(null);
    setBusy(true);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("no-getusermedia");
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      const lm = landmarkerRef.current;
      if (lm) await lm.setOptions({ runningMode: "VIDEO" });
      smootherRef.current.reset();
      lastPoseRef.current = null;
      lostRef.current = 0;
      perfRef.current = { samples: 0, total: 0, skip: false };
      setLowPerf(false);
      setSrc({ w: v.videoWidth || 1280, h: v.videoHeight || 720 });
      engineRef.current?.setPose(null);
      modeRef.current = "camera";
      setMode("camera");
      setFace("searching");
      startLoop();
      // nếu camera bị rút / ngắt giữa chừng
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        stopCamera(); modeRef.current = "idle"; setMode("idle"); setFace("idle");
        setError("Camera đã bị ngắt kết nối. Hãy kiểm tra thiết bị rồi bật lại.");
      });
    } catch (e) {
      setError(cameraErrorMessage(e));
      modeRef.current = "idle";
      setMode("idle");
    } finally {
      setBusy(false);
    }
  }, [startLoop, stopCamera, setFace]);

  const turnOffCamera = useCallback(() => {
    stopCamera();
    modeRef.current = "idle";
    setMode("idle");
    setFace("idle");
    engineRef.current?.setPose(null);
    engineRef.current?.render();
  }, [stopCamera, setFace]);

  /* ---------- Tải ảnh ---------- */
  const onFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!ACCEPT.includes(file.type)) { setError("Định dạng không hợp lệ. Chỉ hỗ trợ JPG, JPEG, PNG hoặc WEBP."); return; }
    if (file.size > MAX_IMAGE_BYTES) { setError("Ảnh quá lớn (tối đa 15MB). Hãy chọn ảnh nhỏ hơn."); return; }
    setBusy(true);
    try {
      let bmp: ImageBitmap;
      try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
      catch { throw new Error("Không đọc được ảnh. File có thể bị hỏng hoặc không phải ảnh."); }
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
      stopCamera();
      cancelAnimationFrame(rafRef.current);
      const c = photoRef.current!;
      c.width = w; c.height = h;
      c.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
      bmp.close();

      modeRef.current = "image";
      setSrc({ w, h });
      setMode("image");
      smootherRef.current.reset();
      lastPoseRef.current = null;
      engineRef.current?.setPose(null);
      setFace("searching");

      const lm = landmarkerRef.current ?? (await getFaceLandmarker());
      landmarkerRef.current = lm;
      await lm.setOptions({ runningMode: "IMAGE" });
      const res = lm.detect(c);
      await lm.setOptions({ runningMode: "VIDEO" });
      if (!res.faceLandmarks.length) {
        setFace("none-in-image");
      } else {
        const i = pickMainFace(res.faceLandmarks);
        const pose = estimatePose(res.faceLandmarks[i], res.facialTransformationMatrixes?.[i]?.data, w, h);
        lastPoseRef.current = pose;
        engineRef.current?.setPose(pose);
        setFace(res.faceLandmarks.length > 1 ? "multi" : "tracking");
      }
      // render sau khi canvas đã đúng kích thước
      requestAnimationFrame(() => requestAnimationFrame(() => engineRef.current?.render()));
    } catch (e) {
      setError((e as Error).message || "Không xử lý được ảnh.");
      modeRef.current = "idle"; setMode("idle"); setFace("idle");
    } finally {
      setBusy(false);
    }
  }, [stopCamera, setFace]);

  /* ---------- Chọn mẫu kính (không khởi động lại camera) ---------- */
  const selectProduct = useCallback((id: string) => {
    setActiveId(id);
    activeRef.current = id;
    const engine = engineRef.current;
    const p = getProduct(id);
    if (!engine || !p) return;
    engine.ensureLoaded(p).then(() => {
      if (activeRef.current !== id) return;
      engine.setActive(id);
      if (lastPoseRef.current) engine.setPose(lastPoseRef.current);
      setModels((m) => ({ ...m, [id]: { s: "ready" } }));
      if (modeRef.current !== "camera") engine.render();
    }).catch((e: Error) => setModels((m) => ({ ...m, [id]: { s: "error", msg: e.message } })));
  }, []);

  /* ---------- Hiệu chỉnh ---------- */
  const persist = (next: Record<string, Calibration>) => {
    try { localStorage.setItem(CAL_KEY, JSON.stringify(next)); } catch {}
  };
  const updateCal = (key: keyof Calibration, value: number) => {
    const next = { ...cals, [activeId]: { ...cals[activeId], [key]: value } };
    setCals(next);
    persist(next);
    engineRef.current?.setCalibration(activeId, next[activeId]);
    if (modeRef.current !== "camera") engineRef.current?.render();
  };
  const resetCal = () => {
    const next = { ...cals, [activeId]: { ...active.calibration } };
    setCals(next);
    persist(next);
    engineRef.current?.setCalibration(activeId, next[activeId]);
    if (modeRef.current !== "camera") engineRef.current?.render();
  };
  const copyCal = async () => {
    const c = cals[activeId];
    const txt = `calibration: ${JSON.stringify(c)},`;
    try { await navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { window.prompt("Sao chép cấu hình:", txt); }
  };
  useEffect(() => {
    engineRef.current?.setDebugOccluder(debugHead);
    if (modeRef.current !== "camera") engineRef.current?.render();
  }, [debugHead]);

  /* ---------- Chụp ảnh ---------- */
  const takePhoto = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const source = modeRef.current === "camera" ? videoRef.current : photoRef.current;
    if (!source) return;
    try { setShot(engine.capture(source, modeRef.current === "camera")); }
    catch { setError("Không chụp được ảnh. Hãy thử lại."); }
  };
  const download = () => {
    if (!shot) return;
    const a = document.createElement("a");
    a.href = shot;
    a.download = `fittify-${activeId}-${Date.now()}.png`;
    document.body.appendChild(a); a.click(); a.remove();
  };

  const cal = cals[activeId];
  const ready = mode !== "idle";
  const msg = (() => {
    switch (faceState) {
      case "searching": return ai === "ready" ? { t: "Đang tìm khuôn mặt…", c: "bg-white/90 text-ink" } : ai === "error" ? { t: "AI nhận diện chưa sẵn sàng — xem thông báo bên dưới", c: "bg-red-200 text-ink" } : { t: "Đang tải AI nhận diện khuôn mặt…", c: "bg-white/90 text-ink" };
      case "tracking": return { t: mode === "camera" ? "Đang theo dõi khuôn mặt" : "Đã nhận diện khuôn mặt", c: "bg-mint-500 text-ink" };
      case "multi": return { t: "Có nhiều khuôn mặt — đang gắn kính cho khuôn mặt lớn nhất", c: "bg-amber-300 text-ink" };
      case "lost": return { t: "Không thấy khuôn mặt — nhìn thẳng camera, tăng ánh sáng, không che mặt", c: "bg-amber-300 text-ink" };
      case "none-in-image": return { t: "Không nhận diện được khuôn mặt trong ảnh — hãy dùng ảnh chụp rõ mặt, đủ sáng", c: "bg-red-200 text-ink" };
      default: return null;
    }
  })();

  return (
    <div className="container-x py-6 md:py-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">Virtual Try-On Studio</span>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-4xl">Thử kính trực tiếp trên khuôn mặt</h1>
        </div>
        <Link href={`/product/${activeId}`} className="btn btn-ghost btn-sm">← Quay lại trang sản phẩm</Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        {/* ---------- Khu vực trung tâm ---------- */}
        <div className="min-w-0">
          <div ref={boxRef} className="relative flex h-[62vh] min-h-[340px] items-center justify-center overflow-hidden rounded-3xl bg-ink lg:h-[min(72vh,660px)]">
            <div className="relative" style={{ width: stage.w, height: stage.h, transform: mirror ? "scaleX(-1)" : undefined }}>
              <video ref={videoRef} playsInline muted className="absolute inset-0 h-full w-full" style={{ display: mode === "camera" ? "block" : "none" }} />
              <canvas ref={photoRef} className="absolute inset-0 h-full w-full" style={{ display: mode === "image" ? "block" : "none" }} />
              <canvas ref={glRef} className="absolute inset-0 h-full w-full" style={{ display: ready ? "block" : "none" }} />
            </div>

            {!ready && (
              <div className="absolute inset-0 grid place-items-center p-6 text-center text-white">
                <div className="max-w-md">
                  <div className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-mint-500 text-ink">
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8a2 2 0 0 1 2-2h1.5l1.2-1.8A1 1 0 0 1 9.5 4h5a1 1 0 0 1 .8.2L16.5 6H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z"/><circle cx="12" cy="12.5" r="3.5"/></svg>
                  </div>
                  <h2 className="text-xl font-bold">Bắt đầu thử kính</h2>
                  <p className="mt-2 text-sm leading-relaxed text-white/70">
                    Bật camera để kính bám theo chuyển động đầu, hoặc tải ảnh chân dung lên. Hình ảnh chỉ được xử lý ngay trên thiết bị của bạn — không tải lên máy chủ.
                  </p>
                  <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                    <button className="btn btn-primary" onClick={startCamera} disabled={busy}>{busy ? "Đang mở camera…" : "Bật camera"}</button>
                    <label className="btn btn-ghost cursor-pointer !border-white/70 !text-white hover:!bg-white hover:!text-ink">
                      Tải ảnh lên
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
                    </label>
                  </div>
                  <p className="mt-4 text-xs text-white/45">Trình duyệt sẽ hỏi quyền sử dụng camera khi bạn bấm “Bật camera”.</p>
                </div>
              </div>
            )}

            {ready && msg && (
              <div className={`absolute left-3 top-3 max-w-[85%] rounded-full px-4 py-2 text-xs font-semibold shadow ${msg.c}`} role="status">{msg.t}</div>
            )}
            {ready && lowPerf && (
              <div className="absolute bottom-3 left-3 max-w-[85%] rounded-full bg-white/90 px-4 py-2 text-xs font-medium" role="status">Thiết bị xử lý hơi chậm — đã giảm tải để chạy mượt hơn.</div>
            )}
            {ready && models[activeId]?.s === "loading" && (
              <div className="absolute right-3 top-3 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold">Đang tải mô hình kính…</div>
            )}
            {ready && faceState === "tracking" && mode === "camera" && (
              <div className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/50 px-3 py-1 text-[11px] text-white/80">Quay đầu / cúi / ngẩng để xem kính bám theo</div>
            )}
          </div>

          {(error || ai === "error" || models[activeId]?.s === "error") && (
            <div className="mt-3 space-y-2" role="alert">
              {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
              {ai === "error" && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">Không tải được AI nhận diện khuôn mặt ({aiError}). Kiểm tra kết nối mạng rồi tải lại trang, hoặc tải file <code>face_landmarker.task</code> vào <code>public/models/</code> (xem README).</p>}
              {models[activeId]?.s === "error" && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{models[activeId]?.msg}</p>}
            </div>
          )}

          {/* ---------- Chọn sản phẩm ---------- */}
          <div className="mt-5">
            <h2 className="mb-3 text-sm font-semibold text-ink/70">Chọn mẫu kính</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label="Mẫu kính">
              {PRODUCTS.map((p) => {
                const sel = p.id === activeId;
                const st = models[p.id]?.s;
                return (
                  <button key={p.id} role="radio" aria-checked={sel} onClick={() => selectProduct(p.id)}
                    className={`relative rounded-2xl border-2 bg-white p-2 text-left transition ${sel ? "border-ink shadow-[0_8px_24px_-12px_rgba(0,0,0,.5)]" : "border-line hover:border-ink/40"}`}>
                    {sel && <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-mint-500 text-[11px] font-bold">✓</span>}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image} alt="" className="aspect-[4/3] w-full rounded-xl bg-mist object-contain p-2" />
                    <div className="px-1 pb-1 pt-2">
                      <div className="truncate text-sm font-semibold">{p.name.replace("FITTiFY ", "")}</div>
                      <div className="text-xs text-ink/50">{st === "loading" ? "Đang tải…" : st === "error" ? "Lỗi tải file" : formatVND(p.price)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ---------- Công cụ ---------- */}
        <aside className="space-y-4">
          <div className="rounded-3xl border border-line p-5">
            <h2 className="text-sm font-semibold">Công cụ</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {mode === "camera"
                ? <button className="btn btn-dark btn-sm" onClick={turnOffCamera}>Tắt camera</button>
                : <button className="btn btn-dark btn-sm" onClick={startCamera} disabled={busy}>Bật camera</button>}
              <label className="btn btn-ghost btn-sm cursor-pointer">
                Tải ảnh
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              <button className="btn btn-primary btn-sm col-span-2" onClick={takePhoto} disabled={!ready}>📸 Chụp ảnh kết quả</button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink/50">
              {ai === "loading" ? "Đang tải AI nhận diện khuôn mặt (chỉ lần đầu)…" : ai === "ready" ? "AI nhận diện sẵn sàng · xử lý hoàn toàn trên thiết bị của bạn." : ""}
            </p>
          </div>

          <div className="rounded-3xl border border-line p-5">
            <button className="flex w-full items-center justify-between text-left" onClick={() => setShowCal((s) => !s)} aria-expanded={showCal}>
              <h2 className="text-sm font-semibold">Điều chỉnh kính · {active.name.replace("FITTiFY ", "")}</h2>
              <span className="text-xs text-ink/50">{showCal ? "Thu gọn" : "Mở"}</span>
            </button>
            {showCal && (
              <div className="mt-4 space-y-3">
                {SLIDERS.map((s) => (
                  <label key={s.key} className="block">
                    <div className="mb-1 flex justify-between text-xs"><span className="font-medium">{s.label}</span><span className="tabular-nums text-ink/50">{cal[s.key].toFixed(s.digits)}{s.unit}</span></div>
                    <input type="range" min={s.min} max={s.max} step={s.step} value={cal[s.key]} onChange={(e) => updateCal(s.key, parseFloat(e.target.value))} />
                  </label>
                ))}
                <div className="flex gap-2 pt-1">
                  <button className="btn btn-ghost btn-sm flex-1" onClick={resetCal}>Reset</button>
                  <button className="btn btn-ghost btn-sm flex-1" onClick={copyCal}>{copied ? "Đã sao chép" : "Sao chép cấu hình"}</button>
                </div>
                <label className="flex items-center gap-2 pt-1 text-xs text-ink/60">
                  <input type="checkbox" checked={debugHead} onChange={(e) => setDebugHead(e.target.checked)} /> Hiện khối che đầu (để kiểm tra)
                </label>
                <p className="text-[11px] leading-relaxed text-ink/45">Thông số được lưu riêng cho từng mẫu trên trình duyệt này. “Sao chép cấu hình” để dán vào <code>src/data/products.ts</code> làm mặc định.</p>
              </div>
            )}
          </div>

          <div className="rounded-3xl bg-mint-50 p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-mint-700">Đang chọn</div>
            <div className="mt-1 text-lg font-bold">{active.name}</div>
            <div className="text-sm text-ink/60">{formatVND(active.price)}</div>
            <div className="mt-4 flex gap-2">
              <button className="btn btn-dark btn-sm flex-1" onClick={() => cart.add(active.id)}>Thêm vào giỏ</button>
              <Link href="/cart" className="btn btn-ghost btn-sm flex-1">Giỏ hàng{cart.count ? ` (${cart.count})` : ""}</Link>
            </div>
          </div>
        </aside>
      </div>

      {/* ---------- Xem ảnh chụp ---------- */}
      {shot && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Ảnh kết quả" onClick={() => setShot(null)}>
          <div className="max-h-full w-full max-w-xl overflow-auto rounded-3xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={shot} alt={`Ảnh thử ${active.name}`} className="w-full rounded-2xl" />
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <button className="btn btn-primary" onClick={download}>Tải ảnh</button>
              <button className="btn btn-dark" onClick={() => { cart.add(active.id); }}>Thêm vào giỏ</button>
              <button className="btn btn-ghost" onClick={() => setShot(null)}>Đóng</button>
            </div>
            <p className="mt-3 text-center text-xs text-ink/50">Ảnh chỉ nằm trên thiết bị của bạn, chưa được lưu hay gửi đi đâu.</p>
          </div>
        </div>
      )}
    </div>
  );
}
