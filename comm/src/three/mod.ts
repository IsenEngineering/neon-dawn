import { Mesh } from "three/webgpu"
import setup_mesh from "./mesh/mod"
import setup from "./setup";
import setup_navigation from "./navigation/mod"

export default async (parent: HTMLElement) => {
	const { scene, camera, renderer, pipeline } = await setup(parent)
	const { earth, update: update_props, setup: setup_props } = await setup_mesh(scene)

	// runtime //
	let lastTime = 0
	const tick = 1000 / 60; // 60fps
	const navigation = setup_navigation(earth, camera)
	setup_props(navigation().page)
	function animate(t: number) {
		if (t - lastTime >= tick) {
			const delta = (t - lastTime) / 1000 // seconds since last frame
			lastTime = t

			const page = navigation().page
			const transition = navigation().transition_update
			if (transition) transition(delta, active => {
				if (active) {
					update_props.fleet(delta)
					pipeline.render()
				}
			})
			switch (page) {
				case 'blank':
					break
				case 'equipe':
				case 'concept':
				case 'accueil':
					update_props.all(delta)
					pipeline.render()
					break
			}
		}
	}

	renderer.setAnimationLoop(animate)

	// cleanup function
	return () => {
		renderer.setAnimationLoop(null)
    	pipeline.dispose?.()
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
