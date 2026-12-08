import {
  Box3,
  Color,
  Group,
  Material,
  Mesh,
  MeshPhysicalMaterial,
  Object3D,
  Vector3,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const loader = new GLTFLoader();

export class ModelLoadError extends Error {
  constructor(public url: string, public reason: string) {
    super(`Không tải được file kính "${url}": ${reason}`);
  }
}

/**
 * Tải 1 file GLB gốc của sản phẩm. KHÔNG sửa hình dáng / màu sắc.
 * Chỉ điều chỉnh cách hiển thị tròng kính (xem prepareLensMaterial).
 */
export async function loadGlasses(url: string): Promise<Group> {
  let gltf;
  try {
    gltf = await loader.loadAsync(url);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const hint = /404|not found/i.test(msg)
      ? "file không tồn tại trong thư mục public/models"
      : /JSON|parse|glTF|magic/i.test(msg)
        ? "file GLB bị hỏng hoặc sai định dạng"
        : msg;
    throw new ModelLoadError(url, hint);
  }
  const root = gltf.scene;
  root.traverse((o: Object3D) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.frustumCulled = false;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach(prepareLensMaterial);
  });
  return root;
}

/**
 * Tròng kính trong file gốc dùng KHR_materials_transmission. Transmission cần
 * render thêm một pass nền và hiển thị sai trên canvas trong suốt đặt lên camera,
 * nên chuyển sang vật liệu trong suốt (alpha) với cùng màu & độ bóng.
 * (Chỉ là cách hiển thị — hình dáng, màu gọng, chất liệu gọng giữ nguyên.)
 */
function prepareLensMaterial(m: Material) {
  const p = m as MeshPhysicalMaterial;
  if (p.isMeshPhysicalMaterial && p.transmission > 0) {
    const strength = p.transmission;
    p.transmission = 0;
    p.transparent = true;
    p.opacity = strength >= 0.99 ? 0.16 : 0.3;
    p.depthWrite = false;
    p.envMapIntensity = 1.4;
    p.needsUpdate = true;
  }
}

export function disposeObject(root: Object3D) {
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => m.dispose());
  });
}

export function measure(root: Object3D) {
  const box = new Box3().setFromObject(root);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  return { box, size, center };
}

export const tint = (c: string) => new Color(c);
