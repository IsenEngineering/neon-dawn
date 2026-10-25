import { AmbientLight, PerspectiveCamera, Scene, Vector3 } from "three/webgpu"
import setup_renderer from "./renderer/mod"

const FOV = 65
const CAMERA_POSITION = window.innerWidth > 800
	? new Vector3(0, 0, -10)
	: new Vector3(0, 0, -15)
export default async (parent: HTMLElement) => {
	const scene = new Scene()

	const light = new AmbientLight(0xFFF, 2000)
	scene.add(light)

	const aspect = window.innerWidth / window.innerHeight

	const local_fov = localStorage.getItem('fov')
	const fov = local_fov !== null ? parseInt(local_fov) : FOV
	const camera = new PerspectiveCamera(fov < 60 ? FOV : fov, aspect, 0.1, 30000)
	camera.position.copy(CAMERA_POSITION)



	const { renderer, pipeline, shader, quality } = await setup_renderer(scene, camera)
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

	return {
		scene,
		camera,
		renderer,
		pipeline,
		shader,
		quality,
		fov: {
			get: () => camera.getEffectiveFOV(),
			set: (fov: number) => {
				localStorage.setItem('fov', fov.toString())
				camera.fov = fov
				camera.updateProjectionMatrix()
			}
		}
	}
}
