"use client";
import { use, useState } from "react";
import ModelViewer from "@/components/ModelViewerLazy";
import { getProduct } from "@/data/products";

/** Công cụ dev: dựng ảnh đại diện từ chính file GLB (xem scripts/render-thumbnails.mjs). */
export default function Thumb({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const p = getProduct(id);
  const [ready, setReady] = useState(false);
  if (!p) return null;
  return (
    <div id="thumb" data-ready={ready} style={{ width: 800, height: 600, background: "transparent" }}>
      <ModelViewer url={p.model.url} autoRotate={false} interactive={false} azimuth={24} elevation={10} className="h-full w-full" onReady={() => setReady(true)} />
    </div>
  );
}
