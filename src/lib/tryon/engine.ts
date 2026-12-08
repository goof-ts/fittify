import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MathUtils,
  OrthographicCamera,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  WebGLRenderer,
  Texture,
  Vector2,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Calibration, Product } from "@/data/products";
import { NEUTRAL_CALIBRATION } from "@/data/products";
import { disposeObject, loadGlasses } from "./glassesModel";
import type { FacePose } from "./pose";

/**
 * Khối che đầu (invisible occluder): chỉ ghi depth, giúp càng kính bên xa
 * biến mất sau mặt khi quay đầu thay vì xuyên qua. Toạ độ theo mét, gốc = giữa hai đồng tử.
 * Có thể bật hiển thị trong bảng điều chỉnh để tinh chỉnh.
 */
export const HEAD_OCCLUDER = {
  center: [0, -0.02, -0.095] as [number, number, number],
  radii: [0.071, 0.095, 0.095] as [number, number, number],
};

/** Khoảng cách mặt phẳng tròng kính tới mặt phẳng đồng tử (mét). */
export const GLASSES_FORWARD = 0.015;

type Source = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement;

export class TryOnEngine {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(0, 1, 1, 0, -5000, 5000);
  private root = new Group(); // vị trí/xoay/tỉ lệ theo khuôn mặt
  private holders = new Map<string, Group>(); // theo sản phẩm: hiệu chỉnh
  private loading = new Map<string, Promise<void>>();
  private products = new Map<string, Product>();
  private calibrations = new Map<string, Calibration>();
  private occluder: Mesh;
  private env: Texture;
  private pmrem: PMREMGenerator;
  private activeId: string | null = null;
  private hasPose = false;
  private srcW = 1280;
  private srcH = 720;
  private disposed = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.pmrem = new PMREMGenerator(this.renderer);
    this.env = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.env;

    const key = new DirectionalLight(0xffffff, 1.2);
    key.position.set(0.3, 0.8, 1);
    this.scene.add(key);

    const geo = new SphereGeometry(1, 40, 28);
    const mat = new MeshBasicMaterial({ colorWrite: false });
    this.occluder = new Mesh(geo, mat);
    this.occluder.renderOrder = -10;
    this.root.add(this.occluder);
    this.applyOccluderShape();
    this.scene.add(this.root);
    this.root.visible = false;
  }

  private applyOccluderShape() {
    const { center, radii } = HEAD_OCCLUDER;
    this.occluder.position.set(...center);
    this.occluder.scale.set(...radii);
  }

  /** Kích thước ảnh nguồn (px) = hệ toạ độ cảnh; kích thước hiển thị (CSS px) cho renderer. */
  setSourceSize(w: number, h: number) {
    this.srcW = w;
    this.srcH = h;
    this.camera.left = 0;
    this.camera.right = w;
    this.camera.top = h;
    this.camera.bottom = 0;
    this.camera.updateProjectionMatrix();
  }

  setDisplaySize(cssW: number, cssH: number, pixelRatio = Math.min(window.devicePixelRatio || 1, 2)) {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(Math.max(1, Math.round(cssW)), Math.max(1, Math.round(cssH)), false);
  }

  /** Tải mô hình 1 lần; các lần sau trả về ngay (không tải lại khi đổi mẫu). */
  ensureLoaded(product: Product): Promise<void> {
    this.products.set(product.id, product);
    if (!this.calibrations.has(product.id)) this.calibrations.set(product.id, { ...product.calibration });
    if (this.holders.has(product.id)) return Promise.resolve();
    const pending = this.loading.get(product.id);
    if (pending) return pending;

    const p = loadGlasses(product.model.url).then((model) => {
      if (this.disposed) {
        disposeObject(model);
        return;
      }
      const pivot = new Group();
      model.position.set(-product.model.anchor[0], -product.model.anchor[1], -product.model.anchor[2]);
      pivot.add(model);
      const holder = new Group();
      holder.add(pivot);
      holder.visible = this.activeId === product.id;
      this.root.add(holder);
      this.holders.set(product.id, holder);
      this.applyCalibration(product.id);
    });
    this.loading.set(product.id, p);
    p.catch(() => this.loading.delete(product.id)); // cho phép thử lại
    return p;
  }

  isLoaded(id: string) {
    return this.holders.has(id);
  }

  setActive(id: string) {
    this.activeId = id;
    this.holders.forEach((h, key) => (h.visible = key === id));
  }

  setCalibration(id: string, c: Calibration) {
    this.calibrations.set(id, { ...c });
    this.applyCalibration(id);
  }

  private applyCalibration(id: string) {
    const holder = this.holders.get(id);
    const c = this.calibrations.get(id) ?? NEUTRAL_CALIBRATION;
    if (!holder) return;
    // vị trí tính bằng mét (mm → m); root có scale nên tự quy đổi sang pixel
    holder.position.set(c.posX / 1000, c.posY / 1000, GLASSES_FORWARD + c.posZ / 1000);
    holder.rotation.set(MathUtils.degToRad(c.rotX), MathUtils.degToRad(c.rotY), MathUtils.degToRad(c.rotZ));
    holder.scale.set(c.scale * c.width, c.scale, c.scale);
  }

  setDebugOccluder(show: boolean) {
    const m = this.occluder.material as MeshBasicMaterial;
    m.colorWrite = show;
    m.transparent = show;
    m.opacity = show ? 0.25 : 1;
    m.color.set(0x5fd38d);
    m.wireframe = show;
    m.needsUpdate = true;
  }

  /** Cập nhật tư thế khuôn mặt (null = không thấy mặt). */
  setPose(pose: FacePose | null) {
    if (!pose) {
      this.root.visible = false;
      this.hasPose = false;
      return;
    }
    const product = this.activeId ? this.products.get(this.activeId) : null;
    const frameWidth = product?.model.frameWidth ?? 0.14;
    const fit = product?.model.fit ?? 0.94;
    const s = (pose.faceWidth * fit) / frameWidth; // pixel nguồn trên mỗi mét
    this.root.position.copy(pose.position);
    this.root.quaternion.copy(pose.quaternion);
    this.root.scale.setScalar(s);
    this.root.visible = true;
    this.hasPose = true;
  }

  get tracking() {
    return this.hasPose;
  }

  render() {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Chụp ảnh kết quả: ghép khung hình nguồn + kính 3D ở độ phân giải gốc.
   * @param mirror true khi đang xem webcam dạng gương
   */
  capture(source: Source, mirror: boolean): string {
    const maxSide = 1920;
    const k = Math.min(1, maxSide / Math.max(this.srcW, this.srcH));
    const w = Math.round(this.srcW * k);
    const h = Math.round(this.srcH * k);

    const prevSize = this.renderer.getSize(new Vector2());
    const prevPR = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.render();

    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const ctx = out.getContext("2d")!;
    ctx.save();
    if (mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source as CanvasImageSource, 0, 0, w, h);
    ctx.drawImage(this.canvas, 0, 0, w, h);
    ctx.restore();

    this.renderer.setPixelRatio(prevPR);
    this.renderer.setSize(prevSize.x, prevSize.y, false);
    this.render();
    return out.toDataURL("image/png");
  }

  dispose() {
    this.disposed = true;
    this.holders.forEach((h) => disposeObject(h));
    this.holders.clear();
    this.occluder.geometry.dispose();
    (this.occluder.material as MeshBasicMaterial).dispose();
    this.env.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  
  }
}


