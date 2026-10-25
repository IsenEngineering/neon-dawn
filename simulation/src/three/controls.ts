import { OrbitControls } from "three/examples/jsm/Addons.js"
import { Object3D, PerspectiveCamera, Vector3, WebGPURenderer } from "three/webgpu"

export default (camera: PerspectiveCamera, renderer: WebGPURenderer) => {
	let enabled = false
	let getTarget: (() => Vector3 | undefined) | null = null
	const controls = new OrbitControls(camera, renderer.domElement)

	const focus = (getter: () => Vector3 | undefined) => {
		getTarget = getter
	}

	controls.autoRotate = false

	return {
		controls,
		toggle(value: boolean) {
			enabled = value
			controls.enabled = enabled
		},
		update() {
			if (getTarget) {
				const target = getTarget()
				if (target) controls.target.copy(target)
			}
			if(enabled) controls.update()
		},
		focus,
		setTarget(mesh: Object3D) {
			focus(() => mesh.position)
		}
	}
}
