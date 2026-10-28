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

const ISS_RADIUS = 5
const ISS_ANGULAR_SPEED = 0.01 // rad/s

export default {
	create_iss: load_iss,
	/** Position de l'ISS à l'instant `t_s` (secondes), calculée sans état : orbite circulaire dans le plan XY. */
	position_at: (t_s: number) => {
		const angle = (ISS_ANGULAR_SPEED * t_s) % (Math.PI * 2)
		return new Vector3(ISS_RADIUS * Math.cos(angle), ISS_RADIUS * Math.sin(angle), 0)
	}
}
