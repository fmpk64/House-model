// node pack_theater.mjs in.glb out.glb : reorder, quantize and meshopt-compress
import { createRequire } from 'module'; const r = createRequire('/opt/kit/'); 
const { NodeIO } = r('@gltf-transform/core'), { ALL_EXTENSIONS, EXTMeshoptCompression } = r('@gltf-transform/extensions'), { quantize, reorder } = r('@gltf-transform/functions'), { MeshoptEncoder } = r('meshoptimizer');
await MeshoptEncoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }); const d = await io.read(process.argv[2]);
await d.transform(reorder({ encoder: MeshoptEncoder }), quantize({ pattern: /^(POSITION|NORMAL|TANGENT|TEXCOORD_1)/, quantizePosition: 16, quantizeNormal: 8, quantizeTexcoord: 16 })); d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); await io.write(process.argv[3], d);
