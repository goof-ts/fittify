import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 bg-ink text-white">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo className="text-white" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">
            Kính mắt trực tuyến kết hợp công nghệ thử kính ảo AI. Thử trước, chọn đúng, mua yên tâm.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Khám phá</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/60">
            <li><Link href="/collection" className="hover:text-white">Bộ sưu tập</Link></li>
            <li><Link href="/try-on" className="hover:text-white">Thử kính ảo</Link></li>
            <li><Link href="/cart" className="hover:text-white">Giỏ hàng</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold">Liên hệ</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/60">
            <li>hello@fittify.example</li>
            <li>Hotline: 0900 000 000</li>
            <li>Việt Nam</li>
          </ul>
          <p className="mt-3 text-xs text-white/40">(Thông tin liên hệ mẫu — cập nhật trong src/components/Footer.tsx)</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-white/40">© {new Date().getFullYear()} FITTiFY. Hình ảnh khuôn mặt được xử lý trên trình duyệt, không tải lên máy chủ.</div>
    </footer>
  );
}
