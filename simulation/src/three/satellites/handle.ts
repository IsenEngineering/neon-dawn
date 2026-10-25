
import { InstancedMesh, Matrix4, Vector3, type Mesh } from "three/webgpu"
import { GLTFLoader } from "three/examples/jsm/Addons.js"
import { matrixFromPosition } from "./math"
import ctx from "./store"

export const load_satellite = async () => {
	const loader = new GLTFLoader()
	const collection = await loader.loadAsync("/models/satellite.glb")

	return collection.scene
}

const MAX_SATELLITE = 1000
export default async () => {
	const mesh = await load_satellite()
	const source = mesh.children.at(0) as Mesh

	const instance = new InstancedMesh(source.geometry, source.material, MAX_SATELLITE)
	instance.name = "satellite-instance"
	instance.frustumCulled = false

	instance.count = 0

	// instanciate a satellite
	// [x] give handle to change color, name, position and rotation
	// [ ] destroy it
	// [ ] enable path viewer
	// [ ] ping its light
	// [ ] throw laser

	const _matrix = new Matrix4()
	type Entry = { index: number, rotation: Vector3, position: Vector3, color: [number, number, number] }
	const collection: Map<string, Entry> = new Map()
	return {
		instance,
		instanciate(satellite: [string, string]): boolean {
			const id = satellite[0] + '|' + satellite[1]
			if(instance.count >= MAX_SATELLITE) return false
			if(collection.has(id)) return false

			const index = instance.count++
			collection.set(id, {
				index,
				rotation: new Vector3(0, 0, 0),
				position: new Vector3(0, 0, 0),
				color: [255, 255, 255]
			})

			const matrix = matrixFromPosition(new Vector3(0, 0, 0), new Vector3(0, 0, 0), _matrix)
			instance.setMatrixAt(index, matrix)
			instance.instanceMatrix.needsUpdate = true

			ctx.set.add(...satellite)
			return true
		},
		position(satellite: [string, string]): Vector3 | undefined {
			return collection.get(satellite[0] + '|' + satellite[1])?.position
		},
		update_color(satellite: [string, string], color: [number, number, number]): boolean {
			const id = satellite[0] + '|' + satellite[1]
			const entry = collection.get(id)
			if (!entry) return false

			collection.set(id, {
				...entry,
				color
			})

			// todo
			return true
		},
		update_position(satellite: [string, string], position: [number, number, number]): boolean {
			const id = satellite[0] + '|' + satellite[1]
			const entry = collection.get(id)
			if (!entry) return false

			const vec3_position = new Vector3(...position)

			const matrix = matrixFromPosition(vec3_position, entry.rotation, _matrix)
			instance.setMatrixAt(entry.index, matrix)
			instance.instanceMatrix.needsUpdate = true

			collection.set(id, {
				...entry,
				position: vec3_position
			})

			return true
		},
		update_rotation(satellite: [string, string], rotation: [number, number, number]): boolean {
			const id = satellite[0] + '|' + satellite[1]
			const entry = collection.get(id)
			if(!entry) return false
			const vec3_rotation = new Vector3(...rotation)

			const matrix = matrixFromPosition(entry.position, vec3_rotation, _matrix)
			instance.setMatrixAt(entry.index, matrix)
			instance.instanceMatrix.needsUpdate = true

			collection.set(id, {
				...entry,
				rotation: vec3_rotation
			})

			return true
		},
		update(satellite: [string, string], position: [number, number, number], rotation: [number, number, number]): boolean {
			const id = satellite[0] + '|' + satellite[1]
			const entry = collection.get(id)
			if(!entry) return false
			const vec3_position = new Vector3(...position)
			const vec3_rotation = new Vector3(...rotation)

			const matrix = matrixFromPosition(vec3_position, vec3_rotation, _matrix)
			instance.setMatrixAt(entry.index, matrix)
			instance.instanceMatrix.needsUpdate = true

			collection.set(id, {
				...entry,
				position: vec3_position,
				rotation: vec3_rotation
			})

			return true
		}
	}
}
