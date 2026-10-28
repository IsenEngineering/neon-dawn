import { Color, Group, InstancedBufferAttribute, InstancedMesh, Line, Matrix4, Mesh, Object3D, PointLight, SRGBColorSpace, Vector3 } from "three/webgpu"
import { GLTFLoader } from "three/examples/jsm/Addons.js"
import { matrixFromPosition } from "./math"
import ctx from "./store"
import { SATELLITE_LAYER } from "../layers"
import ping from "./actions/ping"
import laser, { release } from "./actions/laser"

export type SatelliteId = [team: string, name: string]
export type Vec3 = [number, number, number]

export type Entry = {
	index: number,
	rotation: Vector3,
	position: Vector3,
	color: Vec3,
	light: PointLight,
	laser?: {
		line: Line,
		compute_points: () => ([Vector3, Vector3])
	}
}

const MAX_SATELLITE = 1000
const LIGHT_OFFSET: Vec3 = [-2.5, 2, -1.625]
export const LIGHT_INTENSITY = 1
const LIGHT_DISTANCE = 1000

const key = ([team, name]: SatelliteId) => team + '|' + name

const to_color = (color: Vec3) => {
	const [r, g, b] = color.map(channel => channel / 255)
	return new Color().setRGB(r, g, b, SRGBColorSpace)
}

export const load_satellite = async () => {
	const collection = await new GLTFLoader().loadAsync("/models/satellite.glb")

	return collection.scene
}

export default async () => {
	const source = (await load_satellite()).children.at(0) as Mesh

	const instance = new InstancedMesh(source.geometry, source.material, MAX_SATELLITE)
	instance.name = "satellite-instance"
	instance.layers.set(SATELLITE_LAYER)
	instance.frustumCulled = false
	instance.count = 0

	instance.instanceColor = new InstancedBufferAttribute(new Float32Array(MAX_SATELLITE * 3).fill(1), 3)

	let count = 0
	const entries = new Map<string, Entry>()
	const matrix = new Matrix4()
	const lights = new Group()
	lights.name = "satellite-lights"
	const trails = new Group()
	trails.name = "satellite-trails"
	const lasers = new Group()
	lasers.name = "satellite-lasers"

	const write_matrix = ({ index, position, rotation, light, laser }: Entry) => {
		matrixFromPosition(position, rotation, matrix)
		instance.setMatrixAt(index, matrix)
		instance.instanceMatrix.needsUpdate = true
		light.position.set(...LIGHT_OFFSET).applyMatrix4(matrix)
		if (laser) {
			laser.line.geometry.setFromPoints(laser.compute_points())
		}
	}

	const update_transform = (id: SatelliteId, change: (entry: Entry) => void): boolean => {
		const entry = entries.get(key(id))
		if (!entry) return false
		change(entry)
		write_matrix(entry)
		ctx.set.trail.push(...id, entry.position)
		return true
	}

	return {
		instance,
		lights,
		trails,
		lasers,
		instanciate(id: SatelliteId): boolean {
			if (count >= MAX_SATELLITE || entries.has(key(id))) return false

			const light = new PointLight(0xffffff, LIGHT_INTENSITY, LIGHT_DISTANCE)
			light.layers.enable(SATELLITE_LAYER)
			lights.add(light)

			const entry: Entry = {
				index: count++,
				position: new Vector3(0, 0, 0),
				rotation: new Vector3(0, 0, 0),
				color: [255, 255, 255],
				light
			}

			instance.count = count
			entries.set(key(id), entry)
			write_matrix(entry)

			instance.setColorAt(entry.index, to_color([255, 255, 255]))
			if (instance.instanceColor) instance.instanceColor.needsUpdate = true

			ctx.set.add(...id)
			ctx.set.trail.create(...id, trails, to_color(entry.color))
			return true
		},
		remove(id: SatelliteId): boolean {
			const k = key(id)
			const entry = entries.get(k)
			if (!entry) return false

			const last_index = count - 1
			if (entry.index !== last_index) {
				for (const other of entries.values()) {
					if (other.index !== last_index) continue
					other.index = entry.index
					write_matrix(other)
					instance.setColorAt(other.index, to_color(other.color))
					break
				}
			}

			count--
			instance.count = count
			if (instance.instanceColor) instance.instanceColor.needsUpdate = true

			if (entry.laser) release(entry.laser.line, lasers)
			lights.remove(entry.light)
			entries.delete(k)
			ctx.set.remove(...id)
			ctx.set.trail.delete(...id)
			return true
		},
		position: (id: SatelliteId): Vector3 | undefined => entries.get(key(id))?.position,
		update_color(id: SatelliteId, color: Vec3): boolean {
			const entry = entries.get(key(id))
			if (!entry) return false
			entry.color = color

			instance.setColorAt(entry.index, to_color(color))
			entry.light.color.copy(to_color(color))
			ctx.set.trail.color(...id, to_color(color))
			if (instance.instanceColor) instance.instanceColor.needsUpdate = true
			return true
		},
		update_name(id: SatelliteId, name: string): boolean {
			const entry = entries.get(key(id))
			if (!entry) return false
			if (entries.has(name)) return false

			entries.set(key([id[0], name]), entry)
			entries.delete(key(id))
			ctx.set.update_name(...id, name)

			return true
		},
		ping: (id: SatelliteId): boolean => {
			const entry = entries.get(key(id))
			if (!entry) return false

			return ping(entry)
		},
		laser: (id: SatelliteId, targets: Object3D[]) => {
			const entry = entries.get(key(id))
			if (!entry) return false

			ping(entry)
			return laser(entry, lasers, [instance, ...targets])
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
