# FITTiFY – AI Virtual Glasses Try-On (MVP)

Website thử kính ảo: bật webcam hoặc tải ảnh chân dung, chọn 1 trong 4 mẫu kính 3D của FITTiFY và xem kính gắn lên khuôn mặt.
Nhận diện khuôn mặt (MediaPipe) và render 3D (Three.js) chạy **hoàn toàn trên trình duyệt** — ảnh không được tải lên máy chủ.

## 1. Chạy trên máy cá nhân

Yêu cầu: Node.js ≥ 20.

```bash
npm install        # tự sao chép WASM của MediaPipe và thử tải model nhận diện
npm run dev        # http://localhost:3000
```

Camera chỉ hoạt động trên `localhost` hoặc HTTPS.

**Model nhận diện khuôn mặt (`face_landmarker.task`, ~4MB):** `npm install` sẽ cố tải về `public/models/`.
Nếu không tải được (mạng chặn), app tự tải từ Google Storage khi chạy. Có thể tải tay:
https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task → đặt vào `public/models/face_landmarker.task`.

Build production: `npm run build && npm start`.

## 2. Cấu trúc thư mục

```
public/models/        square.glb  bigsquare.glb  cat.glb  round.glb   (4 file gốc của bạn, không chỉnh sửa)
public/products/      product_01..04.png  ảnh đại diện (dựng từ chính file GLB, thay bằng ảnh thật nếu muốn)
public/mediapipe/     WASM MediaPipe (tự sinh bởi npm install)
scripts/              setup-assets.mjs · inspect_glb.py · render-thumbnails.mjs
src/data/products.ts  DANH MỤC SẢN PHẨM + thông số hiệu chỉnh từng mẫu
src/lib/tryon/        faceLandmarker.ts (MediaPipe) · pose.ts (tư thế + làm mượt) · engine.ts (Three.js) · glassesModel.ts
src/components/       TryOnStudio.tsx (trang thử kính) · ModelViewer.tsx · Header/Footer/Cart…
src/app/              /  /collection  /product/[id]  /try-on  /cart
```

## 3. Thư viện

next 16, react 19, typescript, tailwindcss 4, three, @mediapipe/tasks-vision, @fontsource/be-vietnam-pro.

## 4. Đổi giá, tên, mô tả

Mở `src/data/products.ts`, sửa `name`, `price` (VND), `colors`, `description`, `features`, `type`. **Toàn bộ giá/mô tả hiện là dữ liệu mẫu.**
Thay ảnh đại diện: ghi đè `public/products/product_0N.png` (hoặc đổi đường dẫn `image`).

## 5. Thêm mẫu kính 3D mới

1. Chép `ten.glb` vào `public/models/`.
2. `python3 scripts/inspect_glb.py public/models/ten.glb` để xem kích thước/trục (cần numpy).
3. Thêm 1 object vào `PRODUCTS` trong `src/data/products.ts`:
   - `model.url`: `/models/ten.glb`
   - `model.frameWidth`: bề rộng gọng tại bản lề (mét)
   - `model.anchor`: `[0, y, z]` — điểm của kính nằm giữa hai đồng tử (y = tâm tròng kính, z = giữa độ dày gọng trước)
   - `model.fit`: tỉ lệ bề rộng gọng / bề rộng mặt (≈0.92–0.96)
4. Mở `/try-on`, chọn mẫu mới và chỉnh (mục 6). Không cần sửa code Try-On.

Quy ước model: đơn vị mét, +X sang phải, +Y lên, mặt trước kính hướng +Z, càng kính kéo về −Z (cả 4 file hiện tại đều theo quy ước này).

## 6. Chỉnh kính khi bị lệch

Trong `/try-on` → bảng **Điều chỉnh kính** (riêng từng mẫu, lưu trong trình duyệt): Scale, Position X/Y/Z (mm), Rotation X/Y/Z (độ), Chiều rộng gọng. Nút **Reset** về mặc định.
Khi đã ưng ý bấm **Sao chép cấu hình** và dán vào `calibration` của sản phẩm trong `products.ts` để làm mặc định cho mọi khách.
Tuỳ chọn *Hiện khối che đầu* hiển thị khối vô hình giúp càng kính biến mất sau mặt khi quay đầu; kích thước nằm ở `HEAD_OCCLUDER` trong `src/lib/tryon/engine.ts`.

## 7. Ghi chú kỹ thuật

- Vị trí & tỉ lệ kính lấy từ landmarks (giữa hai đồng tử, bề rộng thái dương); hướng xoay lấy từ *facial transformation matrix* của MediaPipe (tự đối chiếu với hướng suy ra từ landmarks, lệch lớn thì dùng landmarks). Làm mượt bằng One-Euro filter + slerp.
- Mỗi mô hình chỉ tải 1 lần; đổi mẫu chỉ bật/tắt hiển thị nên camera không bị giật.
- Tròng kính trong file gốc dùng `KHR_materials_transmission`; khi gắn lên video được hiển thị dạng trong suốt (alpha) để đúng trên nền camera. Hình dáng/màu gọng giữ nguyên.
- `square.glb` và `bigsquare.glb` không có mesh tròng kính; cả 4 mẫu có gọng trước là 1 mesh liền, nên không chỉnh riêng được khoảng cách tròng/cầu kính — dùng *Chiều rộng gọng* và *Position*.
- Giỏ hàng lưu ở `localStorage`; "Đặt hàng" chỉ là form demo, chưa có backend/thanh toán.
