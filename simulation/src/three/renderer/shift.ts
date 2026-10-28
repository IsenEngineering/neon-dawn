import { bloom } from "three/examples/jsm/tsl/display/BloomNode.js";
import { length, pass, saturation, smoothstep, uv } from "three/tsl";
import { Camera, RenderPipeline, Scene, WebGPURenderer } from "three/webgpu";
import { rgbShift } from "three/examples/jsm/tsl/display/RGBShiftNode.js";
import { film } from "three/examples/jsm/tsl/display/FilmNode.js";
import { SATELLITE_LAYER } from "../layers";

const SHIFT_PARAMS = {
	threshold: 0,
	strength: 0.05,
	radius: 0.2,
	exposure: 0.9
}

export default (renderer: WebGPURenderer, scene: Scene, camera: Camera): RenderPipeline => {
	const pipeline = new RenderPipeline(renderer)

	camera.layers.enable(SATELLITE_LAYER)
	const scenePass = pass(scene, camera)
	const color = scenePass.getTextureNode('output')

	const bloomPass = bloom(color, SHIFT_PARAMS.strength, SHIFT_PARAMS.radius, SHIFT_PARAMS.threshold)

	let out: any = color.add(bloomPass)

	// Aberration chromatique légère
	out = rgbShift(out, 0.0015)

	// Couleurs légèrement plus vives
	out = saturation(out, 1.25)

	// Vignette « casque / hublot »
	const vignette = smoothstep(0.85, 0.25, length(uv().sub(0.5)))
	out = out.mul(vignette.mul(0.6).add(0.4))

	// Grain
	out = film(out)

	renderer.toneMappingExposure = Math.pow(SHIFT_PARAMS.exposure, 4.0)
	pipeline.outputNode = out
	return pipeline
}
