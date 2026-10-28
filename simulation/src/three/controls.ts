import { OrbitControls } from "three/examples/jsm/Addons.js"
import { Object3D, PerspectiveCamera, Vector3, WebGPURenderer } from "three/webgpu"

const INTRO_DURATION = 750 // ms
const INTRO_ZOOM = 0.99 ** 75 // final dolly factor (~75 ticks of dollyIn(0.99))

export default (camera: PerspectiveCamera, renderer: WebGPURenderer) => {
	let enabled = false
	let getTarget: (() => Vector3 | undefined) | null = null
	let followed: (() => Vector3 | undefined) | null = null
	let last_target = new Vector3()
	const delta = new Vector3()
	const controls = new OrbitControls(camera, renderer.domElement)
	controls.autoRotate = false

	const focus = (getter: () => Vector3 | undefined) => {
		getTarget = getter
		followed = null
	}

	return {
		controls,
		focus,
		setTarget: (mesh: Object3D) => focus(() => mesh.position),
		toggle(value: boolean) {
			enabled = value
			controls.enabled = value
		},
		update() {
			const target = getTarget?.()
			if (target) {
				// move the camera with the target so the orbit stays centered on it
				// instead of the camera staying still while the target moves away
				if (followed === getTarget) camera.position.add(delta.subVectors(target, last_target))
				last_target.copy(target)
				followed = getTarget
				controls.target.copy(target)
			}
			if (enabled) controls.update()
		},
		/** Ease-in zoom towards the target. */
		zoom_in() {
			const start = performance.now()
			let previous = 0

			const interval = setInterval(() => {
				const t = Math.min((performance.now() - start) / INTRO_DURATION, 1)
				const eased = t * t // slow start, accelerating

				// apply only the share of the total zoom made since the last tick
				controls.dollyIn(1 - (1 - INTRO_ZOOM) * (eased - previous))
				previous = eased

				if (t >= 1) clearInterval(interval)
			}, 10)
		}
	}
}
