import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import { plans, type PlanId, type Pt } from "@/data/plans";
import { outline } from "./geometry";

/** Where the picture of a home is taken from, and what it shows. The live camera rests at the same spot, so the two match. */
export type Look = { az: number; pol: number; r: number; aspect: number };
export type Subject = PlanId | "core";
export const looks: Record<Subject, Look> = {
  corner: { az: 151, pol: 33, r: 52, aspect: 5 / 4 },
  grand: { az: 173, pol: 33, r: 39, aspect: 3 / 2 },
  classic: { az: 173, pol: 33, r: 33, aspect: 5 / 4 },
  core: { az: -24, pol: 38, r: 126, aspect: 5 / 4 },
};
/** the lift lobby in the middle of every floor; turned half round it looks the same, so one picture serves both sides */
export const CORE: Pt[] = [[-17, -11], [17, -11], [17, 11], [-17, 11]];
/** height above the floor the camera looks at */
export const EYE = 0.5;

/** The camera of one layout, drawn in its original place on the plan (x east, y up, z south) and framed tightly around the home. */
export function projector(id: Subject, tall: number, back = false) {
  const l = looks[id], line = id === "core" ? CORE : outline(plans[id]), [x0, y0, x1, y1] = id === "core" ? [-17, -11, 17, 11] : plans[id].box, t = new Vector3((x0 + x1) / 2, EYE, -(y0 + y1) / 2), a = ((l.az + (back ? 180 : 0)) * Math.PI) / 180, p = (l.pol * Math.PI) / 180;
  const cam = new PerspectiveCamera(30, 1, 1, 200);
  cam.position.set(t.x + l.r * Math.sin(p) * Math.sin(a), t.y + l.r * Math.cos(p), t.z + l.r * Math.sin(p) * Math.cos(a));
  cam.lookAt(t); cam.updateMatrixWorld();
  const v = new Vector3(), k = Math.tan(Math.PI / 12);
  let l0 = 9, r0 = -9, b0 = 9, t0 = -9;
  for (const [x, y] of line) for (const h of [-0.5, tall]) {
    v.set(x, h, -y).project(cam); l0 = Math.min(l0, v.x); r0 = Math.max(r0, v.x); b0 = Math.min(b0, v.y); t0 = Math.max(t0, v.y);
  }
  let w = (r0 - l0) * 1.05, h = (t0 - b0) * 1.05;
  if (w / h > l.aspect) h = w / l.aspect; else w = h * l.aspect;
  const cx = (l0 + r0) / 2, cy = (b0 + t0) / 2, near = l.r - 24, far = l.r + 30;
  cam.near = near; cam.far = far;
  cam.projectionMatrix.makePerspective((cx - w / 2) * k * near, (cx + w / 2) * k * near, (cy + h / 2) * k * near, (cy - h / 2) * k * near, near, far);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  return { cam, near, far, matrix: new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) };
}
