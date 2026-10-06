import { Inspector } from "three/examples/jsm/inspector/Inspector.js";
import { NeutralToneMapping, PerspectiveCamera, Scene, WebGPURenderer } from "three/webgpu";


export default async (scene: Scene, camera: PerspectiveCamera) => {
	const renderer = new WebGPURenderer({
		antialias: true,
		alpha: true,
	})

	renderer.toneMapping = NeutralToneMapping
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setSize(window.innerWidth, window.innerHeight);

	// if (import.meta.env.DEV) {
	// 	const inspector = new Inspector()

	// 	inspector.domElement.style.zIndex = '500'
	// 	inspector.domElement.style.position = 'absolute'
	// 	inspector.domElement.style.top = '0'
	// 	inspector.domElement.style.left = '0'

	// 	const cam = inspector.createParameters("Camera")
	// 	cam.add(camera.position, 'x', -10, 10)
	// 	cam.add(camera.position, 'y', -10, 10)
	// 	cam.add(camera.position, 'z', -10, 10)
	// 	cam.add(camera.rotation, 'x', -10, 10)
	// 	cam.add(camera.rotation, 'y', -10, 10)
	// 	cam.add(camera.rotation, 'z', -10, 10)

	// 	renderer.inspector = inspector;
	// }

	const pipeline = Math.random() > 0.1
		? (await import("./bloom_pipeline")).default(renderer, scene, camera)
		: (await import("./dither_pipeline")).default(renderer, scene, camera)

	return { renderer, pipeline }
}
