"use client";
import Link from "next/link";
import { useCart } from "./CartProvider";

export function AddToCart({ id }: { id: string }) {
  const { add } = useCart();
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link href={`/try-on?product=${id}`} className="btn btn-primary flex-1">Thử kính ngay</Link>
      <button className="btn btn-dark flex-1" onClick={() => add(id)}>Thêm vào giỏ hàng</button>
    </div>
  );
}
