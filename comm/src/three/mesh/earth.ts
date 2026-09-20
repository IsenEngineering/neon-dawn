import { Mesh, MeshBasicMaterial, SphereGeometry, SRGBColorSpace, TextureLoader } from "three/webgpu"
import { InnerNavigationEvent, Page } from "../navigation/mod";
import env from "@config";
import { joinPaths } from "@node_modules/@solidjs/router/dist/utils";

const WATER_COLOR = 0x123FA2

export function createEarthSpin(earth: Mesh, {
	sensitivity = 0.0005,   // how much wheel delta affects velocity
	damping = 0.95,         // velocity multiplier per update (0-1, closer to 1 = longer spin)
	maxVelocity = 0.2       // clamp so a huge scroll doesn't send it flying
}) {
	let velocity = 0; // current angular velocity (radians/frame)

	function update(dt: number) {
		if (Math.abs(velocity) > 0.00001) {
			earth.rotateY(velocity * dt)
			velocity *= Math.exp(-damping * dt)
		} else velocity = 0
	}

	function handleWheel(event: WheelEvent) {
		event.preventDefault();
		const delta = event.deltaY;
		velocity += delta * sensitivity;
		velocity = Math.max(-maxVelocity, Math.min(maxVelocity, velocity));
	}

	let lastTouchX = 0;
	const handleTouchStart = (ev: TouchEvent) => lastTouchX = ev.touches[0].clientX
	const handleTouchMove = (ev: TouchEvent) => {
		ev.preventDefault();
		const currentX = ev.touches[0].clientX;
		const delta = lastTouchX - currentX
		lastTouchX = currentX;

		velocity -= delta * sensitivity * 4;
		velocity = Math.max(-maxVelocity * 1.5, Math.min(maxVelocity * 1.5, velocity));
	}

	window.addEventListener('inner-navigation', ev => {
		const event = ev as InnerNavigationEvent

		if (event.detail.page === "accueil") {
			window.addEventListener('wheel', handleWheel, { passive: false })
			window.addEventListener('touchstart', handleTouchStart, { passive: true })
			window.addEventListener('touchmove', handleTouchMove, { passive: false })
		} else {
			window.removeEventListener('wheel', handleWheel)
			window.removeEventListener('touchstart', handleTouchStart)
			window.removeEventListener('touchmove', handleTouchMove)
		}
	})

	return {
		update,
		setup(page: Page) {
			if (page === "accueil") {
				window.addEventListener('wheel', handleWheel, { passive: false })
				window.addEventListener('touchstart', handleTouchStart, { passive: true })
				window.addEventListener('touchmove', handleTouchMove, { passive: false })
			}
		}
	};
}

export default async (): Promise<Mesh> => {
	const loader = new TextureLoader()
	const world_map = await loader.loadAsync(env.base + "/textures/world.webp")
	world_map.colorSpace = SRGBColorSpace

	const dirt_geometry = new SphereGeometry(3, 64, 32);
	const dirt_material = new MeshBasicMaterial({
		map: world_map,
		color: 0xFFFFFF,
		transparent: true,
		toneMapped: false,
		premultipliedAlpha: false,
		reflectivity: 0
	});

	const ocean_geometry = new SphereGeometry(2.999, 32, 16);
	const ocean_material = new MeshBasicMaterial({
		color: WATER_COLOR,
		reflectivity: 1,
	});


	const dirt = new Mesh(dirt_geometry, dirt_material);
	dirt.renderOrder = 99
	const ocean = new Mesh(ocean_geometry, ocean_material)
	dirt.add(ocean)
	return dirt
}
