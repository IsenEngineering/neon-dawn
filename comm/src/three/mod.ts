import { AmbientLight, Mesh, NeutralToneMapping, PerspectiveCamera, Scene, Vector3, WebGPURenderer } from "three/webgpu"
import createEarth, { createEarthSpin } from "./earth";
import createStars from "./stars";
import createSatellite, { createFleets } from "./satellite"
import bloom from "./bloom";
import { Inspector } from "three/examples/jsm/inspector/Inspector.js";

const FOV = 65;
export const EARTH_POSITION = window.innerWidth > 800
	? new Vector3(0, -3, 0)
	: new Vector3(0, -4, 0)
export const EARTH_ROTATION = window.innerWidth > 800
	? new Vector3(1, -1.5, 1.7)
	: new Vector3(0.7, -1.5, 1.7)
export default async (parent: HTMLElement) => {
	// setup //
	const light = new AmbientLight(0xFFF, 2000)
	const scene = new Scene()
	scene.add(light)
	const aspect = window.innerWidth / window.innerHeight
	const camera = new PerspectiveCamera(FOV, aspect, 0.1, 30000)

	const renderer = new WebGPURenderer({
		antialias: true,
		alpha: true,
	})

	renderer.toneMapping = NeutralToneMapping
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setSize(window.innerWidth, window.innerHeight);
	parent.appendChild(renderer.domElement);

	// meshes //
	const earth = await createEarth()
	const { update: update_earth } = createEarthSpin(earth, {
		damping: 0.7,
		maxVelocity: 2,
		sensitivity: 0.001
	})
	const satellite = await createSatellite()
	const stars = createStars()

	// meshes setup //
	const { instanced, update: update_fleet } = createFleets(satellite, {
		count: Math.ceil(window.innerWidth / 10),
		minDistance: 5,
		maxDistance: 20,
		center: EARTH_POSITION
	})

	scene.add(instanced)
	scene.add(stars)
	scene.add(earth);

	camera.position.z = 5
	earth.position.copy(EARTH_POSITION)
	earth.rotation.setFromVector3(EARTH_ROTATION)

	// extra //
	if (import.meta.env.DEV) {
    	renderer.inspector = new Inspector();
	}

	const pipeline = bloom(renderer, scene, camera)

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

	// runtime //
	let lastTime = 0
	const frameInterval = 1000 / 60; // 60fps
	function animate(t: number) {
		if (t - lastTime >= frameInterval) {
			const delta = (t - lastTime) / 1000 // seconds since last frame
			lastTime = t

			earth.rotateY(0.01 * delta)
			update_earth(delta)
			update_fleet(0.25 * delta)

			// renderer.render(scene, camera)
			pipeline.render()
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
