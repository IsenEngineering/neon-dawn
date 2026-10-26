import { Mesh, Vector3 } from "three"
import { GLTFLoader } from "three/examples/jsm/Addons.js"

export const load_iss = async () => {
	const collection = await new GLTFLoader().loadAsync("/models/iss.glb")

	collection.scene.traverse(e => {
		if (e instanceof Mesh) {
			console.info(e.material)
		}
	})
	collection.scene.name = "ISS"
	return collection.scene
}

const angularSpeed = 0.01
export default {
	create_iss: load_iss,
	new_position: (old: Vector3, dt: number) => {
		const angle = angularSpeed * dt
		const cos = Math.cos(angle)
		const sin = Math.sin(angle)

		const x = old.x * cos - old.y * sin
		const y = old.x * sin + old.y * cos
		return {
			position: new Vector3(x, y, 0),
			rotation: new Vector3(0, 0, 0)
		}
	}
}
