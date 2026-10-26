import { Vector3 } from "three"
import { GLTFLoader } from "three/examples/jsm/Addons.js"
import { download } from "~/three/loading"

export type IssQuality = 'low poly' | 'fidèle'

export const iss_quality = {
	get: () => localStorage.getItem('iss-quality') as IssQuality || 'low poly',
	set: (quality: IssQuality) => localStorage.setItem('iss-quality', quality)
}

export const load_iss = async () => {
	const local = localStorage.getItem('iss-quality') as IssQuality
	const collection = local === 'fidèle'
		? await new GLTFLoader().parseAsync(await download("/models/iss.glb"), "/models/")
		: await new GLTFLoader().parseAsync(await download("/models/iss-low-poly.glb"), "/models/")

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
