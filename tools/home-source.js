/* Takes the plain 3D picture that a finished photo of a home is made from.
 *
 * Run `npm run dev`, open the app, paste this file into the browser console, then for example:
 *   await homeSource("grand")          front view of the 3 BHK, saved as home-source-grand-front.png
 *   await homeSource("grand", true)    the same home from behind
 * Homes: "grand", "corner", "classic", and "core" for the lift lobby (front only).
 *
 * The finished photo must keep this exact framing, because the app throws it back onto the 3D home from the same
 * camera. Save it to public/assets/homes/ as <home>-<front|back>-<day|sunset|night>.webp, 2880 pixels wide, with a
 * 1536 pixel copy ending in -s.webp. After changing a plan or its furniture, take new sources and make new photos.
 */
window.homeSource = async (id, back = false, width = 2880) => {
  const { T3, shapeOf, projector, looks } = window, { cam } = projector(id, 1.72, back);
  const canvas = document.createElement("canvas"), gl = new T3.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1); gl.setSize(width, Math.round(width / looks[id].aspect), false);
  gl.shadowMap.enabled = true; gl.shadowMap.type = T3.PCFShadowMap; gl.toneMapping = T3.NoToneMapping;
  const scene = new T3.Scene(), shape = shapeOf(id), home = new T3.Mesh(shape, new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T3.DoubleSide }));
  scene.background = new T3.Color("#15191c"); home.castShadow = home.receiveShadow = true;
  shape.computeBoundingSphere(); const c = shape.boundingSphere.center, sun = new T3.DirectionalLight("#fff3e0", 2.4), box = sun.shadow.camera;
  sun.position.set(c.x - 14, 26, c.z - 16); sun.target.position.copy(c); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  box.left = box.bottom = -16; box.right = box.top = 16; box.near = 1; box.far = 70; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(home, new T3.HemisphereLight("#ffffff", "#b8a898", 1.7), sun, sun.target);
  gl.render(scene, cam);
  const a = document.createElement("a"); a.href = canvas.toDataURL("image/png"); a.download = `home-source-${id}-${back ? "back" : "front"}.png`; a.click();
  gl.dispose(); gl.forceContextLoss();
  return `${a.download}, ${canvas.width} × ${canvas.height}`;
};
