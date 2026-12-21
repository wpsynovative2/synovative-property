"use client";
import { useEffect, useRef } from "react";
import { cityPano } from "@/data/media";
import { skyMix } from "@/lib/light";
import { useApp } from "@/lib/store";

const VS = "#version 300 es\nin vec2 p; out vec2 q; void main() { q = p; gl_Position = vec4(p, 0.0, 1.0); }";
const FS = `#version 300 es
precision highp float; in vec2 q; out vec4 o;
uniform sampler2D a, b, c; uniform vec3 w; uniform float yaw, pitch, fov, asp, north, ratio, frame, head; const float PI = 3.14159265;
vec2 uvOf(vec3 d) { float el = atan(d.y, length(d.xz)); el = atan(tan(clamp(el, -1.5, 1.5)) * (el < 0.0 ? ratio : 1.0)); return vec2(fract(north + atan(d.x, d.z) / (2.0 * PI)), 0.5 - el / PI); }
void main() {
  float t = tan(fov * 0.5); vec3 d = normalize(vec3(q.x * t * asp, q.y * t, 1.0));
  float cp = cos(pitch), sp = sin(pitch); d = vec3(d.x, d.y * cp + d.z * sp, -d.y * sp + d.z * cp);
  float cy = cos(yaw), sy = sin(yaw); vec3 v = vec3(d.x * cy + d.z * sy, d.y, -d.x * sy + d.z * cy);
  vec2 uv = uvOf(v); vec2 dx = dFdx(uv), dy = dFdy(uv); dx.x -= round(dx.x); dy.x -= round(dy.x);
  vec3 col = vec3(0.0);
  if (w.x > 0.001) col += textureGrad(a, uv, dx, dy).rgb * w.x;
  if (w.y > 0.001) col += textureGrad(b, uv, dx, dy).rgb * w.y;
  if (w.z > 0.001) col += textureGrad(c, uv, dx, dy).rgb * w.z;
  if (frame > 0.0) {
    // standing 1.7 m behind the glass: mullions, rail and floor edge in real proportion
    float ch = cos(head), sh = sin(head); vec3 g = vec3(v.x * ch - v.z * sh, v.y, v.x * sh + v.z * ch);
    if (g.z > 0.02) {
      vec2 m = g.xy / g.z * 1.7; m.y += 1.62; float px = 1.7 * t / 500.0 / g.z / g.z + 0.002;
      float e = abs(fract(m.x / 1.875) - 0.5) * 1.875; float bar = smoothstep(0.032 + px, 0.032, e);
      float lit = 0.55 + 0.45 * smoothstep(-0.032, 0.032, (fract(m.x / 1.875) - 0.5) * 1.875);
      vec3 metal = mix(vec3(0.62, 0.53, 0.40), vec3(0.16, 0.14, 0.13), w.z) * lit;
      float sill = smoothstep(0.1 + px, 0.1, m.y), top = smoothstep(3.62 - px, 3.62, m.y);
      vec3 fl = mix(vec3(0.52, 0.41, 0.29), vec3(0.11, 0.09, 0.08), w.z) * (0.75 + 0.25 * smoothstep(-1.5, 0.1, m.y));
      col = mix(col, metal, bar * frame); col = mix(col, metal * 0.8, max(sill, top) * frame);
      col = mix(col, fl, smoothstep(0.0, -px * 2.0, m.y) * frame); col = mix(col, vec3(0.85, 0.82, 0.77) * (1.0 - w.z * 0.75), smoothstep(3.72, 3.72 + px * 2.0, m.y) * frame);
      col *= 1.0 - 0.1 * frame * (1.0 - bar);
    } else col = mix(col, vec3(0.8, 0.76, 0.69) * (1.0 - w.z * 0.75), frame);
  }
  o = vec4(col, 1.0);
}`;

export type PanoProps = {
  /** one picture, or the day / sunset / night set of the city */
  src: string | "city"; heading?: number; level?: number; framed?: boolean; range?: number; className?: string;
  /** changes when the visitor picks another viewpoint, so the camera turns there */
  turnKey?: string | number; onHeading?: (deg: number) => void; pitch?: number;
};
/** Draws a 360 degree photo with its own small WebGL canvas and only redraws when something moves. */
export function PanoView({ src, heading = 0, level, framed = false, range, className = "", turnKey, onHeading, pitch = 0 }: PanoProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const goal = useRef({ yaw: heading, pitch, fov: 68 });
  const live = useRef({ heading, level, framed, range, onHeading, src });
  useEffect(() => { live.current = { heading, level, framed, range, onHeading, src }; });
  const wake = useRef<() => void>(() => {});
  useEffect(() => { const g = goal.current; g.yaw += ((((heading - g.yaw) % 360) + 540) % 360) - 180; g.pitch = pitch; g.fov = 68; wake.current(); }, [heading, pitch, turnKey]);
  useEffect(() => { wake.current(); }, [level, framed]);

  useEffect(() => {
    const cv = ref.current!, gl = cv.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;
    const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "p"), 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["a", "b", "c", "w", "yaw", "pitch", "fov", "asp", "north", "ratio", "frame", "head"].map((n) => [n, gl.getUniformLocation(pr, n)]));
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic"), city = src === "city", big = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192 && Math.max(screen.width, screen.height) * devicePixelRatio > 1100;
    const loaded = [false, false, false]; let dead = false, raf = 0;
    const load = (i: number, url: string) =>
      fetch(url).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((im) => {
        if (dead) return;
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); im.close(); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        loaded[i] = true; cv.dataset.ready = "1"; wake.current();
      });
    ["a", "b", "c"].forEach((n, i) => gl.uniform1i(u[n], i));
    const urls = city ? [cityPano.daySmall, cityPano.sunset, cityPano.night] : [src];
    urls.forEach((p, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([120, 130, 138])); });
    Promise.all(urls.map((p, i) => load(i, p))).then(() => { if (city && big && !dead) load(0, cityPano.day); }).catch(() => { cv.dataset.failed = "1"; });

    const g = goal.current, now = { ...g, w: [1, 0, 0], ratio: 1, frame: live.current.framed ? 1 : 0, head: live.current.heading };
    const weights = (): number[] => (city ? skyMix(useApp.getState().hour) : [1, 0, 0]);
    const want = { w: weights() };
    const draw = () => {
      raf = 0;
      const L = live.current, k = 0.14, dpr = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      const height = 9.2 + 4.5 * ((L.level ?? 19) - 1) + 1.6, ratio = L.level ? Math.min(Math.max(cityPano.height / height, 0.62), 1.9) : 1;
      let move = 0; const ease = (a: number, b: number, f = k) => { const d = (b - a) * f; move = Math.max(move, Math.abs(b - a)); return a + d; };
      now.yaw = ease(now.yaw, g.yaw); now.pitch = ease(now.pitch, g.pitch); now.fov = ease(now.fov, g.fov);
      now.head = L.heading; now.ratio = ease(now.ratio, ratio, 0.09); now.frame = ease(now.frame, L.framed ? 1 : 0);
      want.w = weights(); now.w = now.w.map((v, i) => ease(v, loaded[i] || i === 0 ? want.w[i] : 0, 0.09));
      const rad = Math.PI / 180, sum = now.w[0] + now.w[1] + now.w[2] || 1;
      gl.uniform3f(u.w, now.w[0] / sum, now.w[1] / sum, now.w[2] / sum); gl.uniform1f(u.yaw, now.yaw * rad); gl.uniform1f(u.pitch, now.pitch * rad); gl.uniform1f(u.fov, Math.min(now.fov * rad, 2 * Math.atan((Math.tan(0.84) * H) / W) * (now.fov / 68))); gl.uniform1f(u.asp, W / H);
      gl.uniform1f(u.north, city ? cityPano.north : 0.5); gl.uniform1f(u.ratio, now.ratio); gl.uniform1f(u.frame, now.frame); gl.uniform1f(u.head, now.head * rad);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      L.onHeading?.(((now.yaw % 360) + 360) % 360);
      if (move > 0.002) raf = requestAnimationFrame(draw);
    };
    wake.current = () => { if (!raf && !dead) raf = requestAnimationFrame(draw); };
    const un = useApp.subscribe((s, p) => { if (s.hour !== p.hour) wake.current(); });
    const ro = new ResizeObserver(() => wake.current()); ro.observe(cv);

    const pts = new Map<number, [number, number]>(); let pinch = 0;
    const lim = () => { const r = live.current.range, h = live.current.heading; if (r) g.yaw = Math.min(Math.max(g.yaw, h - r + ((Math.round((g.yaw - h) / 360)) * 360)), h + r + ((Math.round((g.yaw - h) / 360)) * 360)); g.pitch = Math.min(Math.max(g.pitch, -62), 48); g.fov = Math.min(Math.max(g.fov, 28), 84); };
    const down = (e: PointerEvent) => { pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); pinch = 0; };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
      const s = g.fov / cv.clientHeight;
      if (pts.size === 1) { g.yaw -= dx * s; g.pitch += dy * s; } else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) g.fov *= pinch / d; pinch = d; }
      lim(); wake.current();
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); pinch = 0; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); g.fov *= Math.exp(Math.min(Math.max(e.deltaY, -150), 150) * 0.001); lim(); wake.current(); };
    cv.addEventListener("pointerdown", down); cv.addEventListener("pointermove", move); cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("wheel", wheel, { passive: false });
    wake.current();
    return () => { dead = true; cancelAnimationFrame(raf); un(); ro.disconnect(); wake.current = () => {}; cv.removeEventListener("pointerdown", down); cv.removeEventListener("pointermove", move); cv.removeEventListener("pointerup", up); cv.removeEventListener("pointercancel", up); cv.removeEventListener("wheel", wheel); };
  }, [src]);
  return <canvas ref={ref} className={`pano ${className}`} aria-label="360 degree view. Drag to look around, scroll or pinch to zoom." />;
}
