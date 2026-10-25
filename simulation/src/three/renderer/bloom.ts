import { bloom } from "three/examples/jsm/tsl/display/BloomNode.js";
import { pass } from "three/tsl";
import { Camera, RenderPipeline, Scene, WebGPURenderer } from "three/webgpu";

const BLOOM_PARAMS = {
	threshold: 0,
	strength: 0.05,
	radius: 0.2,
	exposure: 1
}

export default (renderer: WebGPURenderer, scene: Scene, camera: Camera): RenderPipeline => {
	const pipeline = new RenderPipeline(renderer)

	const scenePass = pass(scene, camera)
	const scenePassColor = scenePass.getTextureNode('output')
	const bloomPass = bloom(scenePassColor)

	bloomPass.threshold.value = BLOOM_PARAMS.threshold;
	bloomPass.strength.value = BLOOM_PARAMS.strength;
	bloomPass.radius.value = BLOOM_PARAMS.radius;
	renderer.toneMappingExposure = Math.pow(BLOOM_PARAMS.exposure, 4.0);

	pipeline.outputNode = scenePassColor.add(bloomPass)

	return pipeline
}
