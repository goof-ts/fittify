"use client";
import dynamic from "next/dynamic";

const TryOnStudio = dynamic(() => import("./TryOnStudio"), {
  ssr: false,
  loading: () => <div className="container-x grid h-[60vh] place-items-center text-sm text-ink/50">Đang khởi động Studio…</div>,
});
export default TryOnStudio;
