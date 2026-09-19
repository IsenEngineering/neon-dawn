import { Inspector } from "three/examples/jsm/inspector/Inspector.js";
import { bloom } from "three/examples/jsm/tsl/display/BloomNode.js";
import { pass } from "three/tsl";
import { Camera, NeutralToneMapping, PerspectiveCamera, RenderPipeline, Scene, WebGPURenderer } from "three/webgpu";

const BLOOM_PARAMS = {
	threshold: 0,
	strength: 0.05,
	radius: 0.2,
	exposure: 1
};

const setup_pipeline = (renderer: WebGPURenderer, scene: Scene, camera: Camera) => {
	const pipeline = new RenderPipeline(renderer)

	const scenePass = pass(scene, camera);
	const scenePassColor = scenePass.getTextureNode('output')
	const bloomPass = bloom(scenePassColor)
	pipeline.outputNode = scenePassColor.add(bloomPass);

	bloomPass.threshold.value = BLOOM_PARAMS.threshold;
	bloomPass.strength.value = BLOOM_PARAMS.strength;
	bloomPass.radius.value = BLOOM_PARAMS.radius;
	renderer.toneMappingExposure = Math.pow(BLOOM_PARAMS.exposure, 4.0);

	return pipeline
}

export default (scene: Scene, camera: PerspectiveCamera) => {
	const renderer = new WebGPURenderer({
		antialias: true,
		alpha: true,
	})

	renderer.toneMapping = NeutralToneMapping
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setSize(window.innerWidth, window.innerHeight);

	if (import.meta.env.DEV) {
		const inspector = new Inspector()

		inspector.domElement.style.zIndex = '500'
		inspector.domElement.style.position = 'absolute'
		inspector.domElement.style.top = '0'
		inspector.domElement.style.left = '0'

		const cam = inspector.createParameters("Camera")
		cam.add(camera.position, 'x', -10, 10)
		cam.add(camera.position, 'y', -10, 10)
		cam.add(camera.position, 'z', -10, 10)
		cam.add(camera.rotation, 'x', -10, 10)
		cam.add(camera.rotation, 'y', -10, 10)
		cam.add(camera.rotation, 'z', -10, 10)

		renderer.inspector = inspector;
	}

	const pipeline = setup_pipeline(renderer, scene, camera)

	return { renderer, pipeline }
}
