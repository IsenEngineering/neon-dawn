import { Mesh, Scene } from "three/webgpu"
import { createEffect, createRoot } from "solid-js"
import setup_scene from "./scene"
import setup_world from "./world"
import setup_controls from "./controls"
import setup_satellites from "./satellites"
import ctx from "./satellites/store"

const FRAME_TIME = 1000 / 60 // 60fps

export default async (parent: HTMLElement) => {
	const scene = new Scene()
	const await_parallel = await Promise.all([setup_scene(parent, scene), setup_world(scene)])

	const { camera, renderer, pipeline, shader, quality, fov } = await_parallel[0]
	const { earth, texture, iss, update: update_world } = await_parallel[1]
	const ctrl = setup_controls(camera, renderer)

	ctrl.setTarget(earth)

	let last_time = 0
	renderer.setAnimationLoop((t: number) => {
		if (t - last_time < FRAME_TIME) return
		const delta = (t - last_time) / 1000 // seconds since last frame
		last_time = t

		update_world(delta)
		ctrl.update()
		pipeline().render()
	})

	return {
		shader,
		texture,
		fov,
		quality,
		ctrl,
		async enter() {
			ctrl.toggle(true)
			ctrl.zoom_in()

			const satellites = await setup_satellites([earth])
			scene.add(satellites.instance, satellites.lights, satellites.trails, satellites.lasers)

			createRoot(() => createEffect(
				() => ctx.satellites.selected_satellite,
				satellite => {
					if (satellite === 'earth') return ctrl.setTarget(earth)
					if (satellite === 'iss') return ctrl.setTarget(iss)
					ctrl.focus(() => satellites.position(satellite))
				}
			))
		},
		/** Destroy the three instance. */
		cleanup() {
			renderer.setAnimationLoop(null)
			pipeline().dispose?.()
			scene.traverse(obj => {
				if (!(obj instanceof Mesh)) return
				obj.geometry.dispose()
				if (obj.material) {
					const materials = Array.isArray(obj.material) ? obj.material : [obj.material]
					materials.forEach(m => m.dispose())
				}
			})
			renderer.dispose()
			parent.removeChild(renderer.domElement)
		}
	}
}
