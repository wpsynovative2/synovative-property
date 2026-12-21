// Packs the parts from build-tower.py into one compressed GLB.
// usage: node tools/build-tower.mjs <parts_dir> public/assets/models/tower.glb
import { readFileSync, statSync } from "node:fs";
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTMeshoptCompression, KHRMeshQuantization } from "@gltf-transform/extensions";
import { weld, reorder, quantize } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const [dir, out] = process.argv.slice(2);
await MeshoptEncoder.ready;
const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene("tower");
const f32 = (p) => {
  const b = readFileSync(p);
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
for (const name of Object.keys(JSON.parse(readFileSync(`${dir}/manifest.json`)))) {
  const prim = doc
    .createPrimitive()
    .setAttribute("POSITION", doc.createAccessor().setType("VEC3").setArray(f32(`${dir}/${name}.pos`)).setBuffer(buffer))
    .setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(f32(`${dir}/${name}.nor`)).setBuffer(buffer));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
}
await doc.transform(
  weld(),
  reorder({ encoder: MeshoptEncoder }),
  quantize({ quantizePosition: 16, quantizeNormal: 8, quantizationVolume: "mesh" }),
);
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder, "meshopt.decoder": MeshoptDecoder });
await io.write(out, doc);
console.log(out, (statSync(out).size / 1024).toFixed(0) + " KB");
