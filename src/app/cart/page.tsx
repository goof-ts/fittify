"use client";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatVND, getProduct } from "@/data/products";

export default function CartPage() {
  const { lines, total, setQty, remove, clear } = useCart();
  const [checkout, setCheckout] = useState(false);
  const [done, setDone] = useState(false);

  if (done)
    return (
      <div className="container-x grid min-h-[50vh] place-items-center py-16 text-center">
        <div>
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-mint-500 text-2xl">✓</div>
          <h1 className="text-2xl font-extrabold">Đã ghi nhận đơn đặt hàng (bản demo)</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink/60">Bản MVP chưa kết nối thanh toán và máy chủ, nên thông tin chưa được gửi đi đâu.</p>
          <Link href="/collection" className="btn btn-primary mt-6">Tiếp tục mua sắm</Link>
        </div>
      </div>
    );

  return (
    <div className="container-x py-12">
      <span className="eyebrow">Giỏ hàng</span>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Sản phẩm đã chọn</h1>

      {lines.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-mist p-10 text-center">
          <p className="text-ink/60">Giỏ hàng đang trống.</p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/try-on" className="btn btn-primary">Thử kính ngay</Link>
            <Link href="/collection" className="btn btn-ghost">Xem bộ sưu tập</Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <ul className="divide-y divide-line rounded-3xl border border-line">
            {lines.map((l) => {
              const p = getProduct(l.id)!;
              return (
                <li key={l.id} className="flex gap-4 p-4 sm:p-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.name} className="h-24 w-28 shrink-0 rounded-2xl bg-mist object-contain p-2" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-3">
                      <Link href={`/product/${p.id}`} className="font-semibold hover:underline">{p.name}</Link>
                      <span className="font-semibold">{formatVND(p.price * l.qty)}</span>
                    </div>
                    <span className="text-sm text-ink/50">Đơn giá {formatVND(p.price)}</span>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="inline-flex items-center rounded-full border border-line">
                        <button className="h-9 w-9 text-lg" onClick={() => setQty(l.id, l.qty - 1)} aria-label="Giảm số lượng">−</button>
                        <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{l.qty}</span>
                        <button className="h-9 w-9 text-lg" onClick={() => setQty(l.id, l.qty + 1)} aria-label="Tăng số lượng">+</button>
                      </div>
                      <div className="flex gap-4 text-sm">
                        <Link href={`/try-on?product=${p.id}`} className="underline underline-offset-4">Thử lại</Link>
                        <button className="text-red-600 underline underline-offset-4" onClick={() => remove(l.id)}>Xoá</button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <aside className="h-fit rounded-3xl bg-mint-50 p-6">
            <h2 className="font-bold">Tóm tắt đơn hàng</h2>
            <div className="mt-4 flex justify-between text-sm text-ink/70"><span>Tạm tính</span><span>{formatVND(total)}</span></div>
            <div className="mt-2 flex justify-between text-sm text-ink/70"><span>Vận chuyển</span><span>Tính khi đặt hàng</span></div>
            <div className="mt-4 flex justify-between border-t border-ink/10 pt-4 text-lg font-bold"><span>Tổng cộng</span><span>{formatVND(total)}</span></div>
            {!checkout ? (
              <button className="btn btn-dark mt-5 w-full" onClick={() => setCheckout(true)}>Tiến hành đặt hàng</button>
            ) : (
              <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); clear(); setDone(true); }}>
                <input required placeholder="Họ và tên" className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm" />
                <input required type="tel" pattern="[0-9 +]{9,14}" placeholder="Số điện thoại" className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm" />
                <textarea required placeholder="Địa chỉ nhận hàng" rows={2} className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm" />
                <button className="btn btn-dark w-full" type="submit">Xác nhận đặt hàng</button>
                <p className="text-xs text-ink/50">Bản MVP: chưa tích hợp thanh toán, thông tin không được gửi đi.</p>
              </form>
            )}
            <Link href="/collection" className="btn btn-ghost mt-3 w-full">Tiếp tục mua sắm</Link>
          </aside>
        </div>
      )}
    </div>
  );
}
