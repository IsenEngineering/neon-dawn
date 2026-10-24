// import { Inspector } from "three/examples/jsm/inspector/Inspector.js";
import { NeutralToneMapping, PerspectiveCamera, Scene, WebGPURenderer } from "three/webgpu";

export default async (scene: Scene, camera: PerspectiveCamera) => {
	const renderer = new WebGPURenderer({
		antialias: true,
		alpha: true,
	})

	renderer.toneMapping = NeutralToneMapping

	let quality = Math.min(window.devicePixelRatio, 2) as 1 | 2 | 3
	const local_quality = localStorage.getItem('quality')
	if (local_quality && '123'.includes(local_quality)) {
		quality = parseInt(local_quality) as 1 | 2 | 3
	}
	renderer.setPixelRatio(quality);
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

	let pipeline_name = localStorage.getItem('shader') as 'dither' | 'bloom' || (Math.random() > 0.1 ? 'bloom' : 'dither')
	let pipeline = pipeline_name === "bloom"
		? (await import("./bloom_pipeline")).default(renderer, scene, camera)
		: (await import("./dither_pipeline")).default(renderer, scene, camera)

	return {
		renderer,
		quality: {
			get: () => quality,
			set: (q: 1 | 2 | 3) => {
				quality = q
				localStorage.setItem('quality', q.toString())
				renderer.setPixelRatio(quality);
			}
		},
		shader: {
			get: () => pipeline_name,
			set: async (shader: 'bloom' | 'dither') => {
				pipeline_name = shader
				localStorage.setItem('shader', shader)
				pipeline = shader === "bloom"
					? (await import("./bloom_pipeline")).default(renderer, scene, camera)
					: (await import("./dither_pipeline")).default(renderer, scene, camera)
			}
		},
		pipeline: () => pipeline
	}
}
