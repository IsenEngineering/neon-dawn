import { AmbientLight, PerspectiveCamera, Scene, Vector3 } from "three/webgpu"
import setup_renderer from "./renderer"
import { SATELLITE_LAYER } from "./layers"

const DEFAULT_FOV = 65
const MIN_FOV = 60
const CAMERA_POSITION = window.innerWidth > 800
	? new Vector3(0, 0, -10)
	: new Vector3(0, 0, -15)

const initial_fov = () => {
	const stored = localStorage.getItem('fov')
	const fov = stored !== null ? parseInt(stored) : DEFAULT_FOV
	return fov < MIN_FOV ? DEFAULT_FOV : fov
}

export default async (parent: HTMLElement) => {
	const scene = new Scene()
	const ambient = new AmbientLight(0xFFF, 2000)
	ambient.layers.enable(SATELLITE_LAYER)
	scene.add(ambient)

	const camera = new PerspectiveCamera(initial_fov(), window.innerWidth / window.innerHeight, 0.01, 30000)
	camera.position.copy(CAMERA_POSITION)

	const { renderer, pipeline, shader, quality } = await setup_renderer(scene, camera)
	parent.appendChild(renderer.domElement)

	let resize_frame = 0
	window.addEventListener("resize", () => {
		if (resize_frame) cancelAnimationFrame(resize_frame)
		resize_frame = requestAnimationFrame(() => {
			const w = window.innerWidth
			const h = window.innerHeight

			camera.aspect = w / h
			camera.updateProjectionMatrix()
			renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
			renderer.setSize(w, h)
		})
	})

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
