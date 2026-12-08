import Link from "next/link";
import { Product, TYPE_LABEL, formatVND } from "@/data/products";

export function ProductCard({ p }: { p: Product }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white transition hover:-translate-y-1 hover:shadow-[0_20px_40px_-24px_rgba(0,0,0,.35)]">
      <Link href={`/product/${p.id}`} className="block bg-mist">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image} alt={p.name} className="aspect-[4/3] w-full object-contain p-6 transition duration-300 group-hover:scale-105" loading="lazy" />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <span className="eyebrow">{TYPE_LABEL[p.type]}</span>
          <h3 className="mt-1 text-lg font-semibold">{p.name}</h3>
          <p className="mt-1 text-sm text-ink/60">{formatVND(p.price)}</p>
        </div>
        <div className="mt-auto flex gap-2">
          <Link href={`/try-on?product=${p.id}`} className="btn btn-primary btn-sm flex-1">Thử kính</Link>
          <Link href={`/product/${p.id}`} className="btn btn-ghost btn-sm flex-1">Chi tiết</Link>
        </div>
      </div>
    </article>
  );
}
