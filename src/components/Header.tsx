"use client";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "./Logo";
import { useCart } from "./CartProvider";

const NAV = [
  { href: "/", label: "Trang chủ" },
  { href: "/collection", label: "Bộ sưu tập" },
  { href: "/#about", label: "Giới thiệu" },
];

export function Header() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/85 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between">
        <Link href="/" aria-label="FITTiFY - Trang chủ"><Logo /></Link>
        <nav className="hidden items-center gap-8 text-sm font-medium md:flex" aria-label="Điều hướng chính">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-ink/70 transition hover:text-ink">{n.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/try-on" className="btn btn-primary btn-sm hidden sm:inline-flex">Thử kính ngay</Link>
          <Link href="/cart" className="relative grid h-10 w-10 place-items-center rounded-full hover:bg-mist" aria-label={`Giỏ hàng (${count})`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 7h13l-1.2 8.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.7L6 7Zm0 0-.6-2.6A1 1 0 0 0 4.4 3.6H3"/><circle cx="10" cy="20.5" r="1"/><circle cx="16" cy="20.5" r="1"/></svg>
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-mint-500 px-1 text-[11px] font-bold">{count}</span>}
          </Link>
          <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-mist md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Mở menu" aria-expanded={open}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} /></svg>
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-line bg-white md:hidden" aria-label="Điều hướng di động">
          <div className="container-x flex flex-col py-3">
            {[...NAV, { href: "/try-on", label: "Thử kính ngay" }].map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="py-3 text-base font-medium">{n.label}</Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
