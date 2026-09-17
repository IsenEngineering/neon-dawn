import { bloom } from "three/examples/jsm/tsl/display/BloomNode.js";
import { pass } from "three/tsl";
import { Camera, RenderPipeline, Scene, WebGPURenderer } from "three/webgpu";

const PARAMS = {
	threshold: 0,
	strength: 0.05,
	radius: 0.2,
	exposure: 1
};

export default (renderer: WebGPURenderer, scene: Scene, camera: Camera) => {
	const pipeline = new RenderPipeline(renderer)

	const scenePass = pass(scene, camera);
	const scenePassColor = scenePass.getTextureNode('output')
	const bloomPass = bloom(scenePassColor)
	pipeline.outputNode = scenePassColor.add(bloomPass);

	bloomPass.threshold.value = PARAMS.threshold;
	bloomPass.strength.value = PARAMS.strength;
	bloomPass.radius.value = PARAMS.radius;
	renderer.toneMappingExposure = Math.pow(PARAMS.exposure, 4.0);

	return pipeline
}
