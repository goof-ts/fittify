"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getProduct } from "@/data/products";

interface Line { id: string; qty: number }
interface CartCtx {
  lines: Line[];
  count: number;
  total: number;
  add: (id: string, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  toast: string | null;
}
const Ctx = createContext<CartCtx | null>(null);
const KEY = "fittify:cart:v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Line[];
        setLines(parsed.filter((l) => getProduct(l.id) && l.qty > 0));
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch {}
  }, [lines, ready]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const add = useCallback((id: string, qty = 1) => {
    setLines((cur) => {
      const f = cur.find((l) => l.id === id);
      return f ? cur.map((l) => (l.id === id ? { ...l, qty: Math.min(10, l.qty + qty) } : l)) : [...cur, { id, qty }];
    });
    setToast(`Đã thêm ${getProduct(id)?.name ?? "sản phẩm"} vào giỏ hàng`);
  }, []);
  const setQty = useCallback((id: string, qty: number) => {
    setLines((cur) => cur.map((l) => (l.id === id ? { ...l, qty: Math.max(1, Math.min(10, qty)) } : l)));
  }, []);
  const remove = useCallback((id: string) => setLines((c) => c.filter((l) => l.id !== id)), []);
  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartCtx>(() => {
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const total = lines.reduce((s, l) => s + (getProduct(l.id)?.price ?? 0) * l.qty, 0);
    return { lines, count, total, add, setQty, remove, clear, toast };
  }, [lines, add, setQty, remove, clear, toast]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-xl">
          {toast}
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used within CartProvider");
  return c;
}
