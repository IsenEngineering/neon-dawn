import { Scene, Vector3 } from "three/webgpu"
import createEarth, { createEarthSpin } from "./earth";
import createStars from "./stars";
import createSatellite, { createFleets } from "./satellite"
import { Page } from "../navigation/mod";

export const EARTH_POSITION = window.innerWidth > 800
	? new Vector3(0, -3, 0)
	: new Vector3(0, -4, 0)
export const EARTH_ROTATION = window.innerWidth > 800
	? new Vector3(1, -1.5, 1.7)
	: new Vector3(0.7, -1.5, 1.7)
export default async (scene: Scene) => {
	const earth = await createEarth()
	const { update: update_earth, setup: setup_earth } = createEarthSpin(earth, {
		damping: 0.7,
		maxVelocity: 2,
		sensitivity: 0.001
	})
	earth.position.copy(EARTH_POSITION)
	earth.rotation.setFromVector3(EARTH_ROTATION)

	const satellite = await createSatellite()
	const { instanced, update: update_fleet } = createFleets(satellite, {
		count: Math.ceil(window.innerWidth / 10),
		minDistance: 5,
		maxDistance: 20,
		center: EARTH_POSITION
	})

	const stars = createStars()

	scene.add(instanced)
	scene.add(stars)
	scene.add(earth);

	return {
		satellites: instanced,
		stars,
		earth,
		update: {
			earth(dt: number) {
				earth.rotateY(0.01 * dt)
				update_earth(dt)
			},
			fleet(dt: number) {
				update_fleet(0.25 * dt)
			},
			all(dt: number) {
				earth.rotateY(0.01 * dt)
				update_earth(dt)
				update_fleet(0.25 * dt)
			}
		},
		setup(page: Page) {
			setup_earth(page)
		}
	}
}
