"use client";
import { useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { PRODUCTS, TYPE_LABEL, GlassesType } from "@/data/products";

export function CollectionClient({ initialType }: { initialType?: string }) {
  const valid = (initialType && initialType in TYPE_LABEL ? initialType : "all") as GlassesType | "all";
  const [f, setF] = useState<GlassesType | "all">(valid);
  const list = PRODUCTS.filter((p) => f === "all" || p.type === f);
  const chips: [GlassesType | "all", string][] = [["all", "Tất cả"], ...(Object.entries(TYPE_LABEL) as [GlassesType, string][])];
  return (
    <div className="container-x py-12">
      <span className="eyebrow">Bộ sưu tập</span>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Kính FITTiFY</h1>
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo loại kính">
        {chips.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={f === k} onClick={() => setF(k)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition ${f === k ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>{label}</button>
        ))}
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
      {list.length === 0 && <p className="mt-10 text-ink/60">Chưa có sản phẩm trong nhóm này.</p>}
    </div>
  );
}
