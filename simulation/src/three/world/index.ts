import { Scene, Vector3 } from "three/webgpu"
import createEarth from "./earth"
import createStars from "./stars"
import iss from "./iss"

export const EARTH_POSITION = new Vector3(0, 0, 0)
export const EARTH_ROTATION = new Vector3(0, 3.14 / 2, 0)
const EARTH_SPIN_SPEED = 0.01 // rad/s
const TWO_PI = Math.PI * 2

export default async (scene: Scene) => {
	const [{ earth, texture }, iss_instance] = await Promise.all([
		createEarth(), iss.create_iss()
	])
	earth.position.copy(EARTH_POSITION)
	earth.rotation.setFromVector3(EARTH_ROTATION)

	const stars = createStars()

	iss_instance.scale.set(0.001, 0.001, 0.001)
	iss_instance.position.set(5, 0, 0)

	scene.add(stars, earth, iss_instance)

	return {
		stars,
		earth,
		texture,
		iss: iss_instance,
		update: () => {
			const t_s = Date.now() / 1000
			earth.rotation.y = (EARTH_ROTATION.y + EARTH_SPIN_SPEED * t_s) % TWO_PI
			iss_instance.position.copy(iss.position_at(t_s))
		}
	}
}
