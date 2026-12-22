import { ShaderPass } from "postprocessing";
import { GLSL3, ShaderMaterial } from "three";

/**
 * Runs before the bloom. A single pixel that is not a number, or infinite (a shader dividing by zero, or a sun glint
 * brighter than the half-float frame can hold), turns into a large white disk once bloom spreads it, and it comes and goes
 * with the camera. This pass makes such pixels black and caps the rest far above any real light in the scene.
 * The test reads the bits of each number, because some drivers (Apple's among them) optimise isnan() away.
 */
export function cleanPass() {
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms: { inputBuffer: { value: null } },
    vertexShader: /* glsl */ `
      out vec2 vUv;
      void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform sampler2D inputBuffer; in vec2 vUv; out vec4 outColor;
      bool broken(float v) { return (floatBitsToUint(v) & 0x7f800000u) == 0x7f800000u; }
      void main() {
        vec4 c = texture(inputBuffer, vUv);
        if (broken(c.r) || broken(c.g) || broken(c.b)) c.rgb = vec3(0.0);
        outColor = vec4(clamp(c.rgb, 0.0, 10.0), broken(c.a) ? 1.0 : c.a);
      }`,
    depthTest: false, depthWrite: false,
  });
  return new ShaderPass(material, "inputBuffer");
}
