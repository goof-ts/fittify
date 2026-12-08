import Link from "next/link";
import ModelViewer from "@/components/ModelViewerLazy";
import { ProductCard } from "@/components/ProductCard";
import { PRODUCTS, TYPE_LABEL, GlassesType } from "@/data/products";

const LINES: { type: GlassesType; desc: string }[] = [
  { type: "prescription", desc: "Gọng nhẹ, bền, sẵn sàng lắp tròng theo độ cận của bạn." },
  { type: "fashion", desc: "Dáng thời trang, nhấn mạnh cá tính cho mọi outfit." },
  { type: "blue-light", desc: "Giảm mỏi mắt khi học và làm việc trước màn hình." },
];

const BENEFITS = [
  { t: "Thấy ngay khi đeo", d: "Kính 3D bám theo khuôn mặt và chuyển động đầu của bạn theo thời gian thực." },
  { t: "Chọn đúng, ít đổi trả", d: "So sánh nhiều mẫu ngay tại nhà, biết trước dáng kính hợp khuôn mặt." },
  { t: "Riêng tư tuyệt đối", d: "Nhận diện khuôn mặt chạy ngay trên trình duyệt. Ảnh của bạn không bị tải lên máy chủ." },
  { t: "Không cần đăng nhập", d: "Mở trang, bật camera hoặc tải ảnh — thử kính trong vài giây." },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-mint-50">
        <div className="container-x grid items-center gap-8 py-14 md:grid-cols-2 md:py-24">
          <div>
            <span className="eyebrow">AI Virtual Try-On</span>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
              Try Before<br />You Buy.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink/70">
              Trải nghiệm thử kính trực tuyến cùng FITTiFY. Bật camera, chọn gọng và nhìn thấy kính 3D trên chính khuôn mặt bạn.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/try-on" className="btn btn-primary">Thử kính ngay</Link>
              <Link href="/collection" className="btn btn-ghost">Xem bộ sưu tập</Link>
            </div>
          </div>
          <div className="relative mx-auto aspect-[4/3] w-full max-w-xl">
            <div className="absolute inset-6 rounded-[2.5rem] bg-mint-200/70" aria-hidden />
            <ModelViewer url="/models/cat.glb" className="absolute inset-0" azimuth={22} elevation={8} />
            <span className="absolute bottom-2 right-2 rounded-full bg-white px-3 py-1 text-xs font-medium shadow">Kéo để xoay 3D</span>
          </div>
        </div>
      </section>

      {/* Sản phẩm nổi bật */}
      <section className="container-x pt-20" id="featured">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <span className="eyebrow">Nổi bật</span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">4 mẫu kính, thử ngay</h2>
          </div>
          <Link href="/collection" className="hidden text-sm font-semibold underline underline-offset-4 sm:block">Xem tất cả</Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PRODUCTS.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      </section>

      {/* Dòng sản phẩm */}
      <section className="container-x pt-20">
        <span className="eyebrow">Dòng sản phẩm</span>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Chọn theo nhu cầu</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {LINES.map((l) => (
            <Link key={l.type} href={`/collection?type=${l.type}`} className="group rounded-3xl bg-mist p-7 transition hover:bg-mint-100">
              <h3 className="text-xl font-bold">{TYPE_LABEL[l.type]}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/60">{l.desc}</p>
              <span className="mt-6 inline-block text-sm font-semibold">Khám phá →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Lợi ích */}
      <section className="mt-20 bg-ink py-20 text-white">
        <div className="container-x">
          <span className="eyebrow !text-mint-400">Vì sao thử kính ảo</span>
          <h2 className="mt-2 max-w-xl text-3xl font-extrabold tracking-tight">Mua kính online chưa bao giờ yên tâm đến thế.</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((b, i) => (
              <div key={b.t} className="rounded-3xl border border-white/10 p-6">
                <div className="mb-4 grid h-9 w-9 place-items-center rounded-full bg-mint-500 text-sm font-bold text-ink">{i + 1}</div>
                <h3 className="font-semibold">{b.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{b.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Giới thiệu */}
      <section id="about" className="container-x grid gap-10 pt-20 md:grid-cols-2">
        <div>
          <span className="eyebrow">Về FITTiFY</span>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Kính đẹp, vừa mặt — chọn trong vài giây.</h2>
        </div>
        <div className="space-y-4 leading-relaxed text-ink/70">
          <p>FITTiFY là thương hiệu mắt kính trực tuyến dành cho sinh viên và người trẻ đi làm, kết hợp công nghệ AI Virtual Try-On để việc chọn kính online trở nên trực quan.</p>
          <p>Bạn có thể thử kính cận, kính thời trang và kính chống ánh sáng xanh ngay trên khuôn mặt — mọi xử lý hình ảnh diễn ra trên thiết bị của bạn.</p>
          <Link href="/try-on" className="btn btn-dark mt-2">Bắt đầu thử kính</Link>
        </div>
      </section>
    </>
  );
}
