"use client";
import { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping, DirectionalLight, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, WebGLRenderer, Group, Vector3, Box3,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { disposeObject, loadGlasses } from "@/lib/tryon/glassesModel";

interface Props {
  url: string;
  autoRotate?: boolean;
  interactive?: boolean;
  /** góc nhìn ban đầu (độ) – dùng cho ảnh đại diện */
  azimuth?: number;
  elevation?: number;
  className?: string;
  onReady?: () => void;
}

/** Xem mô hình GLB gốc của sản phẩm, xoay bằng chuột / cảm ứng. */
export default function ModelViewer({ url, autoRotate = true, interactive = true, azimuth = 28, elevation = 10, className = "", onReady }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [err, setErr] = useState("");

  useEffect(() => {
    const el = wrap.current!;
    let disposed = false;
    let raf = 0;
    const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:pan-y";
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    const light = new DirectionalLight(0xffffff, 1.1);
    light.position.set(0.5, 1, 1);
    scene.add(light);

    const camera = new PerspectiveCamera(30, 1, 0.01, 10);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enabled = interactive;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.6;

    let model: Group | null = null;
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    loadGlasses(url)
      .then((m) => {
        if (disposed) { disposeObject(m); return; }
        model = m;
        const box = new Box3().setFromObject(m);
        const c = box.getCenter(new Vector3());
        m.position.sub(c);
        scene.add(m);
        const size = box.getSize(new Vector3());
        const aspect = Math.max(camera.aspect, 0.4);
        const r = Math.hypot(size.x, size.z) * 1.6 * Math.max(1, 1.1 / aspect);
        const az = (azimuth * Math.PI) / 180, el2 = (elevation * Math.PI) / 180;
        camera.position.set(Math.sin(az) * Math.cos(el2) * r, Math.sin(el2) * r, Math.cos(az) * Math.cos(el2) * r);
        controls.update();
        setState("ready");
        requestAnimationFrame(() => requestAnimationFrame(() => { renderer.render(scene, camera); onReady?.(); }));
      })
      .catch((e: Error) => { if (!disposed) { setErr(e.message); setState("error"); } });

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible || !model) return;
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      controls.dispose();
      if (model) disposeObject(model);
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [url, autoRotate, interactive, azimuth, elevation, onReady]);

  return (
    <div ref={wrap} className={`relative ${className}`} data-state={state}>
      {state === "loading" && <div className="absolute inset-0 grid place-items-center text-sm text-ink/50">Đang tải mô hình 3D…</div>}
      {state === "error" && <div className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-red-600">{err}</div>}
    </div>
  );
}
