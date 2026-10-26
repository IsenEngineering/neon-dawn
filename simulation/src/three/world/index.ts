import { Scene, Vector3 } from "three/webgpu"
import createEarth from "./earth"
import createStars from "./stars"
import iss from "./iss"

export const EARTH_POSITION = new Vector3(0, 0, 0)
export const EARTH_ROTATION = new Vector3(0, 3.14 / 2, 0)
const EARTH_SPIN_SPEED = 0.01 // rad/s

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
		update: (dt: number) => {
			iss_instance.position.copy(iss.new_position(iss_instance.position, dt).position)
			earth.rotateY(EARTH_SPIN_SPEED * dt)
		}
	}
}
