import { Scene, Vector3 } from "three/webgpu"
import createEarth from "./earth"
import createStars from "./stars"

export const EARTH_POSITION = new Vector3(0, 0, 0)
export const EARTH_ROTATION = new Vector3(0, 3.14 / 2, 0)
const EARTH_SPIN_SPEED = 0.01 // rad/s

export default async (scene: Scene) => {
	const { earth, texture } = await createEarth()
	earth.position.copy(EARTH_POSITION)
	earth.rotation.setFromVector3(EARTH_ROTATION)

	const stars = createStars()

	scene.add(stars, earth)

	return {
		stars,
		earth,
		texture,
		update: (dt: number) => {
			earth.rotateY(EARTH_SPIN_SPEED * dt)
		}
	}
}
