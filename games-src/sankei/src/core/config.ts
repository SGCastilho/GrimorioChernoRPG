import Phaser from "phaser";
import { Field } from "../scenes/field";
// SwiftShader and llvmpipe use the CPU. Avoid a software WebGL pass on those machines.
function renderer() {
  const gl = document.createElement("canvas").getContext("webgl");
  if (!gl) return Phaser.CANVAS;
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return /swiftshader|llvmpipe|software/i.test(gpu)
    ? Phaser.CANVAS
    : Phaser.AUTO;
}
export function startEngine(scene: Field) {
  return new Phaser.Game({
    type: renderer(),
    loader: { imageLoadType: "HTMLImageElement" },
    backgroundColor: "#171728",
    parent: "stage",
    scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
    pixelArt: true,
    roundPixels: true,
    audio: { noAudio: true },
    scene,
    banner: false,
    physics: undefined,
  });
}
