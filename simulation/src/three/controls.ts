import { OrbitControls } from "three/examples/jsm/Addons.js"
import { Object3D, PerspectiveCamera, Vector3, WebGPURenderer } from "three/webgpu"

export default (camera: PerspectiveCamera, renderer: WebGPURenderer) => {
	let enabled = false
	const controls = new OrbitControls(camera, renderer.domElement)

	return {
		controls,
		toggle(value: boolean) {
			enabled = value
			controls.enabled = enabled
		},
		update() {
			if(enabled) controls.update()
		},
		setTarget(mesh: Object3D) {
			controls.target = mesh.position
			controls.update()
		},
		setPosition(position: Vector3) {
			controls.target = position
			controls.update()
		}
	}
}
