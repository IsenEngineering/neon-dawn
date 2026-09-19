import { Group, InstancedMesh, Mesh, Object3DEventMap, Vector3, MathUtils, Quaternion, Matrix4 } from "three/webgpu"
import { GLTFLoader } from "three/examples/jsm/Addons.js"

const OFFSETROTATION = new Quaternion().setFromAxisAngle(
    new Vector3(0, 1, 0), // Axe X
    Math.PI / 2                // Angle de PI/2 (90 degrés)
);
const SCALE = new Vector3(0.1, 0.1, 0.1)
const matrixFromPosition = (position: Vector3, source: Matrix4, center: Vector3) => {
	const instanceMatrix = new Matrix4()
	const finalMatrix = new Matrix4()
	const directionToCenter = new Vector3()
        .subVectors(center, position)
        .normalize();

    // Direction locale par défaut (axe Z négatif)
    const localForward = new Vector3(0, 0, -1);

    // Calculer le quaternion
    let quat = new Quaternion();
    if (directionToCenter.length() > 0) {
        quat.setFromUnitVectors(localForward, directionToCenter);
    } else {
        quat.identity();
    }

	quat.multiply(OFFSETROTATION)
	instanceMatrix.compose(position, quat, SCALE)

	finalMatrix.copy(instanceMatrix).multiply(source)
	return { matrix: finalMatrix, quat }
}

type FleetsOption = { count: number, minDistance: number, maxDistance: number, center: Vector3 }
type CollectionEntry = {
	index: number
	position: Vector3
	quaternion: Quaternion
	distance: number
	axis: Vector3
	angularSpeed: number
}
type Collection = CollectionEntry[]
export const createFleets = (mesh: Group<Object3DEventMap>, option: FleetsOption) => {
	const source = mesh.children.at(0) as Mesh
	source.updateMatrix()

	const instanced = new InstancedMesh(source.geometry, source.material, option.count)
	instanced.name = `${source.name || 'satellite'}-instanced`

	// vitesse angulaire de référence : plus ce facteur est grand, plus l'ensemble tourne vite
	const BASE_ANGULAR_SPEED = 2

	const collection: Collection = []
	for (let i = 0; i < option.count; i++) {
		const distance = MathUtils.randFloat(option.minDistance, option.maxDistance)
		const theta = Math.random() * Math.PI * 2
		const phi = Math.random() > 0
			? (Math.random() * Math.PI - Math.PI / 2)
			: (Math.random() * Math.PI + (3 * Math.PI) / 2)

		const position = new Vector3(
			option.center.z + distance * Math.sin(theta) * Math.cos(phi),
			option.center.y + distance * Math.sin(theta) * Math.sin(phi),
			option.center.x + distance * Math.cos(theta),
		)

		// axe de révolution aléatoire, propre à chaque satellite, pour éviter
		// que tous les satellites orbitent dans le même plan
		const axis = new Vector3(
			Math.random() * 2 - 1,
			Math.random() * 2 - 1,
			Math.random() * 2 - 1,
		).normalize()

		// plus distance est petit, plus angularSpeed est grand (relation inverse)
		const angularSpeed = BASE_ANGULAR_SPEED / distance

		const { matrix, quat } = matrixFromPosition(position, source.matrix, option.center)
		instanced.setMatrixAt(i, matrix)

		collection.push({
			index: i,
			position,
			quaternion: quat,
			distance,
			axis,
			angularSpeed,
		})
	}
	instanced.frustumCulled = false
	instanced.instanceMatrix.needsUpdate = true

	const rotationQuat = new Quaternion()
	const relative = new Vector3()

	return {
		instanced,
		collection,
		update(dt: number) {
			for (const item of collection) {
				// rotation autour du centre, sur l'axe propre au satellite
				rotationQuat.setFromAxisAngle(item.axis, item.angularSpeed * dt)

				relative.copy(item.position).sub(option.center)
				relative.applyQuaternion(rotationQuat)
				item.position.copy(relative).add(option.center)

				// recalcule l'orientation (lookAt vers le centre) à la nouvelle position
				const { matrix, quat } = matrixFromPosition(item.position, source.matrix, option.center)
				instanced.setMatrixAt(item.index, matrix)
				item.quaternion = quat
			}
			instanced.instanceMatrix.needsUpdate = true
		}
	}
}

// export const createFleets_old = (mesh: Group<Object3DEventMap>, option: FleetsOption) => {
// 	const source = mesh.children.at(0) as Mesh
// 	source.updateMatrix()

// 	const instanced = new InstancedMesh(source.geometry, source.material, option.count)
// 	instanced.name = `${source.name || 'satellite'}-instanced`

// 	const collection: Collection = []
// 	for (let i = 0; i < option.count; i++) {
// 		const distance = MathUtils.randFloat(option.minDistance, option.maxDistance)
// 		const theta = Math.random() * Math.PI * 2
// 		const phi = Math.random() > 0
// 			? (Math.random() * Math.PI - Math.PI / 2)
// 			: (Math.random() * Math.PI + (3 * Math.PI) / 2)

// 		const position = new Vector3(
// 			option.center.z + distance * Math.sin(theta) * Math.cos(phi),
// 			option.center.y + distance * Math.sin(theta) * Math.sin(phi),
// 			option.center.x + distance * Math.cos(theta),
// 		)

// 		const { matrix, quat } = matrixFromPosition(position, source.matrix, option.center)
// 		instanced.setMatrixAt(i, matrix)

// 		collection.push({
// 			index: i,
// 			position,
// 			quaternion: quat,
// 			distance: position.distanceTo(option.center),
// 		})
// 	}
// 	instanced.frustumCulled = false
// 	instanced.instanceMatrix.needsUpdate = true


// 	return {
// 		instanced,
// 		collection,
// 		update(dt: number) {
// 			// update the rotation
// 		}
// 	}
// }

export default async () => {
	const loader = new GLTFLoader()
	const collection = await loader.loadAsync("/models/satellite.glb")

	const satellite = collection.scene
	satellite.scale.set(0.2, 0.2, 0.2)
	return satellite
}
