import { Mesh } from "three/webgpu"
import setup_mesh from "./mesh/mod"
import setup from "./setup";
import controls from "./controls";
import setup_authority from "./satellites/mod";
import ctx from "./satellites/store";
import { createEffect, createRoot } from "solid-js";

export default async (parent: HTMLElement) => {
	const { scene, camera, renderer, pipeline, shader, quality, fov } = await setup(parent)
	const { earth, texture, update: update_props } = await setup_mesh(scene)
	const ctrl = controls(camera, renderer)

	ctrl.setTarget(earth)

	// runtime //
	let lastTime = 0
	const tick = 1000 / 60; // 60fps
	function animate(t: number) {
		if (t - lastTime >= tick) {
			const delta = (t - lastTime) / 1000 // seconds since last frame
			lastTime = t

			update_props.all(delta)
			ctrl.update()
			pipeline().render()
		}
	}

	renderer.setAnimationLoop(animate)

	return {
		shader,
		texture,
		fov,
		quality,
		async enter() {
			ctrl.toggle(true)

			const duration = 750
			const targetDolly = 0.99 ** 75 // where 0.99^75 ≈ your old final zoom (~75 ticks of dollyIn(0.99))
			const startTime = performance.now()
			let prevEased = 0

			const interval = setInterval(() => {
				const t = Math.min((performance.now() - startTime) / duration, 1)
				const eased = t * t // ease-in: slow start, accelerating

				// how much of the total zoom to apply this tick = delta of eased progress
				const delta = eased - prevEased
				prevEased = eased

				ctrl.controls.dollyIn(1 - (1 - targetDolly) * delta)

				if (t >= 1) clearInterval(interval)
			}, 10)
			const satellites = await setup_authority()
			scene.add(satellites.instance)

			createRoot(() => createEffect(
				() => ctx.satellites.selected_satellite,
				satellite => {
					const team = ctx.satellites.selected_team
					if (satellite === null || team === null) return ctrl.setTarget(earth)
					ctrl.focus(() => satellites.position([team, satellite]))
				}
			))
		},
		// orbit controls
		ctrl,
		// cleanup function to destroy three instance
		cleanup() {
			renderer.setAnimationLoop(null)
	    	pipeline().dispose?.()
			scene.traverse(obj => {
				if (obj instanceof Mesh) {
		        	obj.geometry.dispose();
			        if (obj.material) {
			            (Array.isArray(obj.material) ? obj.material : [obj.material])
			                .forEach(m => m.dispose());
			        }
				}
	    	})
	    	renderer.dispose()
	     	parent.removeChild(renderer.domElement)
		}
	}
}
