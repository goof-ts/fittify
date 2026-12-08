"use client";
import dynamic from "next/dynamic";

const ModelViewer = dynamic(() => import("./ModelViewer"), {
  ssr: false,
  loading: () => <div className="grid h-full w-full place-items-center text-sm text-ink/50">Đang tải mô hình 3D…</div>,
});
export default ModelViewer;
