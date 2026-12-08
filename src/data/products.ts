/**
 * DANH MỤC SẢN PHẨM FITTiFY
 * ------------------------------------------------------------------
 * Để thêm kính mới:
 *  1) Chép file .glb vào public/models/
 *  2) Chép ảnh đại diện vào public/products/
 *  3) Thêm 1 object vào mảng PRODUCTS bên dưới (chạy `python3 scripts/inspect_glb.py <file>`
 *     để lấy `frameWidth` và `anchor` gợi ý).
 *  4) Mở /try-on, chỉnh thanh trượt cho đến khi vừa mặt, bấm "Sao chép cấu hình" và dán vào `calibration`.
 *
 * Giá, mô tả, loại kính, màu bên dưới là DỮ LIỆU MẪU — hãy sửa theo thực tế.
 */

export type GlassesType = "prescription" | "fashion" | "blue-light";

export const TYPE_LABEL: Record<GlassesType, string> = {
  prescription: "Kính cận",
  fashion: "Kính thời trang",
  "blue-light": "Kính chống ánh sáng xanh",
};

/** Thông số hiệu chỉnh riêng cho từng mẫu (đơn vị thân thiện với người dùng). */
export interface Calibration {
  /** Nhân tỉ lệ tổng thể (1 = vừa với bề rộng mặt theo `fit`) */
  scale: number;
  /** Dịch ngang / dọc / sâu — milimét (theo kích thước kính thật) */
  posX: number;
  posY: number;
  posZ: number;
  /** Xoay bù — độ */
  rotX: number;
  rotY: number;
  rotZ: number;
  /** Kéo giãn chiều rộng gọng (1 = giữ nguyên thiết kế gốc) */
  width: number;
}

export const NEUTRAL_CALIBRATION: Calibration = {
  scale: 1,
  posX: 0,
  posY: 0,
  posZ: 0,
  rotX: 0,
  rotY: 0,
  rotZ: 0,
  width: 1,
};

export interface ModelSpec {
  /** Đường dẫn file GLB trong /public */
  url: string;
  /** Bề rộng gọng tại bản lề (mét) — đo từ file gốc */
  frameWidth: number;
  /**
   * Điểm trên mô hình sẽ đặt trùng với điểm giữa hai đồng tử (mét, toạ độ model).
   * x = 0 (đối xứng), y = tâm tròng kính, z = mặt phẳng giữa của gọng trước.
   */
  anchor: [number, number, number];
  /** Tỉ lệ bề rộng gọng / bề rộng mặt (đo giữa hai thái dương). Mẫu to hơn → số lớn hơn. */
  fit: number;
}

export interface Product {
  id: string;
  name: string;
  type: GlassesType;
  price: number; // VND
  colors: { name: string; hex: string }[];
  description: string;
  features: string[];
  image: string;
  model: ModelSpec;
  calibration: Calibration;
}

export const PRODUCTS: Product[] = [
  {
    id: "square",
    name: "FITTiFY Square",
    type: "prescription",
    price: 690_000,
    colors: [
      { name: "Đen bóng", hex: "#0b0b0c" },
      { name: "Nickel tối", hex: "#4a4743" },
    ],
    description:
      "Gọng vuông thanh thoát, vành đầy đủ với cầu mũi liền khối. Dáng gọn, hợp khuôn mặt tròn và oval, phù hợp đeo học tập cả ngày.",
    features: ["Gọng acetate đen bóng", "Bản lề nickel tối", "Cầu mũi liền khối", "Dùng được cho tròng cận"],
    image: "/products/product_01.png",
    model: { url: "/models/square.glb", frameWidth: 0.1421, anchor: [0, 0.0181, -0.005], fit: 0.94 },
    calibration: { ...NEUTRAL_CALIBRATION },
  },
  {
    id: "bigsquare",
    name: "FITTiFY Big Square",
    type: "blue-light",
    price: 790_000,
    colors: [
      { name: "Đen mực", hex: "#0b0b0c" },
      { name: "Vàng satin", hex: "#b08a4a" },
    ],
    description:
      "Gọng vuông bản lớn, càng thon dần và chi tiết bản lề vàng ấm. Mạnh mẽ, hợp làm việc nhiều giờ trước màn hình.",
    features: ["Gọng acetate đen mực", "Bản lề vàng satin, đinh tán", "Càng thon", "Tương thích tròng lọc ánh sáng xanh"],
    image: "/products/product_02.png",
    model: { url: "/models/bigsquare.glb", frameWidth: 0.1429, anchor: [0, 0.0243, -0.005], fit: 0.95 },
    calibration: { ...NEUTRAL_CALIBRATION },
  },
  {
    id: "cat",
    name: "FITTiFY Cat-eye",
    type: "fashion",
    price: 890_000,
    colors: [
      { name: "Đen bóng", hex: "#0b0b0c" },
      { name: "Bạc xước", hex: "#9a9078" },
    ],
    description:
      "Gọng mắt mèo nâng nhẹ khoé ngoài, bản lề bạc xước nổi bật. Dành cho phong cách cá tính, nhấn mạnh đường nét khuôn mặt.",
    features: ["Gọng acetate đen bóng", "Bản lề bạc xước", "Dáng mắt mèo", "Tròng polymer trong"],
    image: "/products/product_03.png",
    model: { url: "/models/cat.glb", frameWidth: 0.1379, anchor: [0, 0.0241, -0.0034], fit: 0.92 },
    calibration: { ...NEUTRAL_CALIBRATION },
  },
  {
    id: "round",
    name: "FITTiFY Round",
    type: "prescription",
    price: 750_000,
    colors: [
      { name: "Đen satin", hex: "#111112" },
      { name: "Nickel", hex: "#6b6a64" },
    ],
    description:
      "Gọng tròn cổ điển, cầu yên ngựa vòm và miếng đệm mũi silicone êm. Phong cách trẻ trung, nhẹ nhàng cho mọi ngày.",
    features: ["Gọng kim loại sơn đen satin", "Miếng đệm mũi silicone", "Cầu yên ngựa vòm", "Dùng được cho tròng cận"],
    image: "/products/product_04.png",
    model: { url: "/models/round.glb", frameWidth: 0.1414, anchor: [0, 0.0248, -0.002], fit: 0.93 },
    calibration: { ...NEUTRAL_CALIBRATION },
  },
];

export const getProduct = (id: string) => PRODUCTS.find((p) => p.id === id);

export const formatVND = (n: number) =>
  new Intl.NumberFormat("vi-VN").format(n) + "₫";
