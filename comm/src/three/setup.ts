import { AmbientLight, PerspectiveCamera, Scene } from "three/webgpu"
import setup_renderer from "./renderer/mod"

const FOV = 65
export default async (parent: HTMLElement) => {
	const scene = new Scene()

	const light = new AmbientLight(0xFFF, 2000)
	scene.add(light)

	const aspect = window.innerWidth / window.innerHeight
	const camera = new PerspectiveCamera(FOV, aspect, 0.1, 30000)
	camera.position.z = 5

	const { renderer, pipeline } = await setup_renderer(scene, camera)
	parent.appendChild(renderer.domElement);

	let resizeRAF = 0
	function handleResize() {
		if (resizeRAF) cancelAnimationFrame(resizeRAF)
			resizeRAF = requestAnimationFrame(() => {
			const w = window.innerWidth
			const h = window.innerHeight

			camera.aspect = w / h
			camera.updateProjectionMatrix()
			renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
			renderer.setSize(w, h)
		})
	}
	window.addEventListener("resize", handleResize)

	return { scene, camera, renderer, pipeline }
}
