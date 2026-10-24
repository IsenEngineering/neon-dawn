import { GLTFLoader } from "three/examples/jsm/Addons.js"

export default async () => {
	const loader = new GLTFLoader()
	const collection = await loader.loadAsync("/models/satellite.glb")

	const satellite = collection.scene
	satellite.scale.set(0.2, 0.2, 0.2)
	return satellite
}
