import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { PRODUCTS, TYPE_LABEL, formatVND, getProduct } from "@/data/products";
import ModelViewer from "@/components/ModelViewerLazy";
import { AddToCart } from "@/components/AddToCart";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = getProduct((await params).id);
  return { title: p ? `${p.name} – FITTiFY` : "Sản phẩm – FITTiFY" };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const p = getProduct((await params).id);
  if (!p) notFound();
  return (
    <div className="container-x py-10">
      <nav className="mb-6 text-sm text-ink/50" aria-label="Breadcrumb">
        <Link href="/collection" className="hover:text-ink">Bộ sưu tập</Link> / <span className="text-ink">{p.name}</span>
      </nav>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-mist">
            <ModelViewer url={p.model.url} className="absolute inset-0" />
            <span className="absolute bottom-3 left-3 rounded-full bg-white px-3 py-1 text-xs font-medium shadow">Kéo để xoay mô hình 3D</span>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt={p.name} className="mt-3 h-24 w-32 rounded-2xl bg-mist object-contain p-2" />
        </div>
        <div>
          <span className="eyebrow">{TYPE_LABEL[p.type]}</span>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{p.name}</h1>
          <p className="mt-3 text-2xl font-semibold">{formatVND(p.price)}</p>
          <p className="mt-5 leading-relaxed text-ink/70">{p.description}</p>

          <h2 className="mt-7 text-sm font-semibold">Màu sắc</h2>
          <ul className="mt-2 flex flex-wrap gap-3">
            {p.colors.map((c) => (
              <li key={c.name} className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm">
                <span className="h-4 w-4 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}
              </li>
            ))}
          </ul>

          <h2 className="mt-7 text-sm font-semibold">Đặc điểm</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-ink/70">
            {p.features.map((f) => <li key={f} className="flex gap-2"><span className="text-mint-700">✓</span>{f}</li>)}
          </ul>

          <div className="mt-9"><AddToCart id={p.id} /></div>
          <p className="mt-3 text-xs text-ink/40">Giá và mô tả là dữ liệu mẫu, cập nhật trong src/data/products.ts.</p>
        </div>
      </div>
    </div>
  );
}
