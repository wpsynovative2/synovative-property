import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapGL } from "maplibre-gl";
import { BufferGeometry, Camera, DoubleSide, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NoColorSpace, Scene, ShaderMaterial, TextureLoader, Vector3, Vector4, WebGLRenderer } from "three";
import { geo } from "@/lib/streets";

const HX = 35.35, HZ = 22.75, R = 4, TOP = 168.6, ROOF = 163;
/** half of the plot photo, metres */
const PX = 66.25, PZ = 53;

/** Outline of the tower with its rounded corners, as short walls that each know which photo they belong to. */
function shell() {
  const ring: [number, number][] = [];
  for (const [cx, cz, from] of [[HX - R, HZ - R, 0], [-HX + R, HZ - R, 90], [-HX + R, -HZ + R, 180], [HX - R, -HZ + R, 270]]) for (let i = 0; i <= 6; i++) { const a = ((from + i * 15) * Math.PI) / 180; ring.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); }
  const p: number[] = [], u: number[] = [], wide = 4 * (HX + HZ), add = (x: number, y: number, z: number, s: number, t: number, kind: number) => { p.push(x, y, z); u.push(s, t, kind); };
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], nx = b[1] - a[1], nz = -(b[0] - a[0]), side = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 1 : 3) : nz > 0 ? 0 : 2;
    // the photos stand side by side: south, east, north, west
    const at = ([x, z]: [number, number]) => [x + HX, 2 * HX + HZ - z, 2 * HX + 2 * HZ + HX - x, 4 * HX + 2 * HZ + z + HZ][side] / wide;
    const s = at(a), t = at(b);
    for (const [q, y, v] of [[a, 0, s], [b, 0, t], [b, TOP, t], [a, 0, s], [b, TOP, t], [a, TOP, s]] as [[number, number], number, number][]) add(q[0], y, q[1], v, 1 - y / TOP, 0);
    add(0, ROOF, 0, 0, 0, 1); add(a[0], ROOF, a[1], 0, 0, 1); add(b[0], ROOF, b[1], 0, 0, 1);
  });
  const box = (hx: number, hz: number, y0: number, y1: number) => {
    const c = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
    c.forEach((a, i) => { const b = c[(i + 1) % 4]; for (const [q, y] of [[a, y0], [b, y0], [b, y1], [a, y0], [b, y1], [a, y1]] as [number[], number][]) add(q[0], y, q[1], 0, 0, 2); });
    for (const i of [0, 1, 2, 0, 2, 3]) add(c[i][0], y1, c[i][1], 0, 0, 3);
  };
  box(24, 9, ROOF, TOP - 0.4);
  for (const [x, z] of [[-PX, -PZ], [PX, -PZ], [PX, PZ], [-PX, -PZ], [PX, PZ], [-PX, PZ]]) add(x, 0.05, z, x / (2 * PX) + 0.5, z / (2 * PZ) + 0.5, 4);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3)); g.setAttribute("aAt", new Float32BufferAttribute(u, 3));
  return g;
}

/** The tower itself, standing on the map: photos of our own 3D model from four sides, at three hours, on a simple solid. */
export function towerLayer(mix: Vector3): CustomLayerInterface & { /** where a height above the tower falls on the screen, in CSS pixels */ point: (y: number) => [number, number] | null } {
  let map: MapGL, gl: WebGLRenderer, scene: Scene, camera: Camera, wall: ShaderMaterial, geometry: BufferGeometry, seen: Matrix4 | null = null;
  const at = new Vector4();
  return {
    id: "tower", type: "custom", renderingMode: "3d",
    point(y) { if (!seen) return null; const c = map.getCanvas(); at.set(0, y, 0, 1).applyMatrix4(seen); return [(at.x / at.w / 2 + 0.5) * c.clientWidth, (0.5 - at.y / at.w / 2) * c.clientHeight]; },
    onAdd(m, context) {
      map = m; scene = new Scene(); camera = new Camera();
      const load = (url: string) => { const t = new TextureLoader().load(url, () => map.triggerRepaint()); t.flipY = false; t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; return t; };
      wall = new ShaderMaterial({
        side: DoubleSide, uniforms: { sides: { value: load("/assets/map/tower.webp") }, plot: { value: load("/assets/city/plot.webp") }, w: { value: mix } },
        vertexShader: "attribute vec3 aAt; varying vec3 v, p; void main() { v = aAt; p = position; gl_Position = projectionMatrix * vec4(position, 1.0); }",
        fragmentShader: `varying vec3 v, p; uniform sampler2D sides, plot; uniform vec3 w;
          vec3 row(float k) { return texture2D(sides, vec2(v.x, (k + clamp(v.y, 0.004, 0.996)) / 3.0)).rgb; }
          void main() {
            vec3 stone = vec3(0.80, 0.79, 0.76) * w.x + vec3(0.88, 0.68, 0.54) * w.y + vec3(0.11, 0.15, 0.21) * w.z, c;
            if (v.z < 0.5) c = row(0.0) * w.x * 1.06 + row(1.0) * w.y * 1.1 + row(2.0) * w.z * 1.35;
            else if (v.z < 1.5) c = stone * 0.82;
            else if (v.z < 2.5) c = stone * 0.7;
            else if (v.z < 3.5) c = stone;
            else {
              float d = length(max(abs(p.xz) - vec2(${HX.toFixed(1)}, ${HZ.toFixed(1)}), 0.0));
              vec2 e = abs(p.xz) - vec2(${(PX - 9).toFixed(1)}, ${(PZ - 9).toFixed(1)}); if (length(max(e, 0.0)) > 8.0) discard;
              c = texture2D(plot, v.xy).rgb * (vec3(1.05) * w.x + vec3(1.1, 0.86, 0.68) * w.y + (vec3(0.16, 0.21, 0.29) + vec3(1.0, 0.66, 0.34) * 0.75 * exp(-d / 9.0)) * w.z);
              c *= 1.0 - 0.42 * exp(-d / 5.0) * (1.0 - 0.8 * w.z);
            }
            gl_FragColor = vec4(c, 1.0);
          }`,
      });
      geometry = shell();
      const mesh = new Mesh(geometry, wall); mesh.frustumCulled = false; scene.add(mesh);
      gl = new WebGLRenderer({ canvas: map.getCanvas(), context: context as WebGL2RenderingContext, antialias: true }); gl.autoClear = false;
    },
    render(_, args: CustomRenderMethodInput) {
      // from far away the tower is drawn larger than life, so it stays easy to find
      const grow = Math.min(Math.max(2 ** (15.2 - map.getZoom()), 1), 3.4);
      const [lng, lat] = geo(0, 0), x = (180 + lng) / 360, y = (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) / 360, s = grow / (40075016.686 * Math.cos((lat * Math.PI) / 180));
      // ours: x east, y up, z south. The map's: x east, y south, z up.
      seen = new Matrix4().fromArray(args.defaultProjectionData.mainMatrix as unknown as number[]).multiply(new Matrix4().set(s, 0, 0, x, 0, 0, s, y, 0, s, 0, 0, 0, 0, 0, 1));
      camera.projectionMatrix.copy(seen);
      gl.resetState(); gl.render(scene, camera); gl.resetState();
    },
    onRemove() { geometry.dispose(); wall.uniforms.sides.value.dispose(); wall.uniforms.plot.value.dispose(); wall.dispose(); gl.dispose(); },
  };
}
