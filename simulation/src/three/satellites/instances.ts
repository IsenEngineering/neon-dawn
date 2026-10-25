import { InstancedMesh, Matrix4, Vector3, type Mesh } from "three/webgpu"
import { GLTFLoader } from "three/examples/jsm/Addons.js"
import { matrixFromPosition } from "./math"
import ctx from "./store"

export type SatelliteId = [team: string, name: string]
export type Vec3 = [number, number, number]

type Entry = { index: number, rotation: Vector3, position: Vector3, color: Vec3 }

const MAX_SATELLITE = 1000

const key = ([team, name]: SatelliteId) => team + '|' + name

export const load_satellite = async () => {
	const collection = await new GLTFLoader().loadAsync("/models/satellite.glb")
	return collection.scene
}

/**
 * Owns the instanced mesh holding every satellite, and exposes
 * per-satellite handles to change position, rotation and color.
 *
 * TODO: destroy, path viewer, ping light, laser
 */
export default async () => {
	const source = (await load_satellite()).children.at(0) as Mesh

	const instance = new InstancedMesh(source.geometry, source.material, MAX_SATELLITE)
	instance.name = "satellite-instance"
	instance.frustumCulled = false
	instance.count = 0

	const entries = new Map<string, Entry>()
	const matrix = new Matrix4()

	const write_matrix = ({ index, position, rotation }: Entry) => {
		instance.setMatrixAt(index, matrixFromPosition(position, rotation, matrix))
		instance.instanceMatrix.needsUpdate = true
	}

	/** Look up a satellite, apply `change` to it and refresh its matrix. */
	const update_transform = (id: SatelliteId, change: (entry: Entry) => void): boolean => {
		const entry = entries.get(key(id))
		if (!entry) return false
		change(entry)
		write_matrix(entry)
		return true
	}

	return {
		instance,
		instanciate(id: SatelliteId): boolean {
			if (instance.count >= MAX_SATELLITE || entries.has(key(id))) return false

			const entry: Entry = {
				index: instance.count++,
				rotation: new Vector3(),
				position: new Vector3(),
				color: [255, 255, 255]
			}
			entries.set(key(id), entry)
			write_matrix(entry)

			ctx.set.add(...id)
			return true
		},
		position: (id: SatelliteId): Vector3 | undefined => entries.get(key(id))?.position,
		update_color(id: SatelliteId, color: Vec3): boolean {
			const entry = entries.get(key(id))
			if (!entry) return false
			entry.color = color // todo: apply to the instance
			return true
		},
		update_position: (id: SatelliteId, position: Vec3) =>
			update_transform(id, entry => entry.position = new Vector3(...position)),
		update_rotation: (id: SatelliteId, rotation: Vec3) =>
			update_transform(id, entry => entry.rotation = new Vector3(...rotation)),
		update: (id: SatelliteId, position: Vec3, rotation: Vec3) =>
			update_transform(id, entry => {
				entry.position = new Vector3(...position)
				entry.rotation = new Vector3(...rotation)
			})
	}
}
