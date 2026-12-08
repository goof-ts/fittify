import { Matrix4, Quaternion, Vector3 } from "three";
import { OneEuro } from "./oneEuro";

export interface Landmark {
  x: number;
  y: number;
  z: number;
}

/** Tư thế khuôn mặt trong toạ độ "pixel nguồn" (gốc ở góc dưới-trái, Y hướng lên, Z hướng về người xem). */
export interface FacePose {
  /** Điểm giữa hai đồng tử */
  position: Vector3;
  quaternion: Quaternion;
  /** Bề rộng mặt giữa hai thái dương (pixel nguồn, tính cả chiều sâu) */
  faceWidth: number;
}

// Chỉ số landmark của MediaPipe Face Mesh (478 điểm)
const LM = {
  rightIris: 468, // mắt phải của người dùng (bên trái ảnh)
  leftIris: 473,
  rightEyeOuter: 33,
  rightEyeInner: 133,
  leftEyeInner: 362,
  leftEyeOuter: 263,
  rightTemple: 234,
  leftTemple: 454,
  forehead: 10,
  chin: 152,
} as const;

const toVec = (l: Landmark, W: number, H: number) =>
  new Vector3(l.x * W, (1 - l.y) * H, -l.z * W); // z của MediaPipe cùng tỉ lệ với x, âm = gần camera

const ANGLE_TOLERANCE = 0.75; // rad (~43°) — ngưỡng sai khác tối đa giữa ma trận & landmark

/**
 * Tính tư thế thô (chưa làm mượt) từ landmarks + facial transformation matrix.
 * - Vị trí & tỉ lệ: lấy từ landmarks (đúng trên ảnh, không phụ thuộc ngầm định camera).
 * - Hướng xoay: ưu tiên ma trận biến đổi của MediaPipe (ổn định hơn); tự đối chiếu với hướng
 *   suy ra từ landmarks, nếu lệch quá lớn thì dùng hướng từ landmarks (an toàn khi quy ước trục khác).
 */
export function estimatePose(
  lm: Landmark[],
  matrix: ArrayLike<number> | undefined,
  W: number,
  H: number,
): FacePose {
  const P = (i: number) => toVec(lm[i], W, H);

  const eyeR =
    lm.length > LM.rightIris
      ? P(LM.rightIris)
      : P(LM.rightEyeOuter).add(P(LM.rightEyeInner)).multiplyScalar(0.5);
  const eyeL =
    lm.length > LM.leftIris
      ? P(LM.leftIris)
      : P(LM.leftEyeOuter).add(P(LM.leftEyeInner)).multiplyScalar(0.5);
  const position = eyeR.clone().add(eyeL).multiplyScalar(0.5);

  const tR = P(LM.rightTemple);
  const tL = P(LM.leftTemple);
  const faceWidth = tR.distanceTo(tL);

  // Hệ trục từ landmarks
  const ex = tL.clone().sub(tR).normalize();
  const up = P(LM.forehead).sub(P(LM.chin)).normalize();
  const ez = new Vector3().crossVectors(ex, up).normalize();
  const ey = new Vector3().crossVectors(ez, ex).normalize();
  const qLm = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(ex, ey, ez));

  let quaternion = qLm;
  if (matrix && matrix.length >= 16) {
    const m = new Matrix4().fromArray(Array.from(matrix));
    const x = new Vector3(), y = new Vector3(), z = new Vector3();
    m.extractBasis(x, y, z);
    if (x.lengthSq() > 1e-8 && y.lengthSq() > 1e-8 && z.lengthSq() > 1e-8) {
      const qM = new Quaternion().setFromRotationMatrix(
        new Matrix4().makeBasis(x.normalize(), y.normalize(), z.normalize()),
      );
      if (qM.angleTo(qLm) < ANGLE_TOLERANCE) quaternion = qM;
    }
  }

  return { position, quaternion, faceWidth };
}

/** Làm mượt tư thế theo thời gian để giảm rung. */
export class PoseSmoother {
  private fx = new OneEuro(1.4, 0.02);
  private fy = new OneEuro(1.4, 0.02);
  private fz = new OneEuro(1.4, 0.02);
  private fw = new OneEuro(0.8, 0.005);
  private q: Quaternion | null = null;

  reset() {
    this.fx.reset();
    this.fy.reset();
    this.fz.reset();
    this.fw.reset();
    this.q = null;
  }

  apply(p: FacePose, tMs: number): FacePose {
    const position = new Vector3(
      this.fx.filter(p.position.x, tMs),
      this.fy.filter(p.position.y, tMs),
      this.fz.filter(p.position.z, tMs),
    );
    const faceWidth = this.fw.filter(p.faceWidth, tMs);
    if (!this.q) this.q = p.quaternion.clone();
    else {
      const diff = this.q.angleTo(p.quaternion);
      // đứng yên → mượt mạnh; quay nhanh → bám sát
      const a = Math.min(0.9, 0.18 + diff * 2.2);
      this.q.slerp(p.quaternion, a);
    }
    return { position, quaternion: this.q.clone(), faceWidth };
  }
}

/** Chọn khuôn mặt chính = khuôn mặt có bounding box lớn nhất. */
export function pickMainFace(faces: Landmark[][]): number {
  let best = 0;
  let bestArea = -1;
  faces.forEach((f, i) => {
    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (const p of f) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const area = (maxX - minX) * (maxY - minY);
    if (area > bestArea) {
      bestArea = area;
      best = i;
    }
  });
  return best;
}
