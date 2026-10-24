import { Scene, Vector3 } from "three/webgpu"
import createEarth from "./earth";
import createStars from "./stars";
// import createSatellite from "./satellite"

export const EARTH_POSITION = window.innerWidth > 800
	? new Vector3(0, 0, -10)
	: new Vector3(0, 0, -15)
export const EARTH_ROTATION = new Vector3(0, 3.14 / 2 * 3, 0)

export default async (scene: Scene) => {
	const { earth, texture } = await createEarth()
	earth.position.copy(EARTH_POSITION)
	earth.rotation.setFromVector3(EARTH_ROTATION)

	// const satellite = await createSatellite()
	// satellite.position.set(0, 2, 0)
	const stars = createStars()

	// scene.add(satellite)
	scene.add(stars)
	scene.add(earth);

	return {
		stars,
		earth,
		texture,
		update: {
			earth(dt: number) {
				earth.rotateY(0.01 * dt)
			},
			all(dt: number) {
				earth.rotateY(0.01 * dt)
			}
		}
	}
}
