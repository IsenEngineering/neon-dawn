import { BufferGeometry, Color, Euler, Group, Line, LineBasicMaterial, Object3D, Quaternion, Raycaster, SRGBColorSpace, Vector3 } from "three/webgpu";
import { Entry } from "../instances";
import { SATELLITE_LAYER } from "../../layers";

const DURATION = 500
const RANGE = 1000
// axe avant du satellite : -Z local, comme dans comm/src/three/mesh/satellite.ts
const FORWARD = new Vector3(-1, -0.45, 0)

const _euler = new Euler()
const _quat = new Quaternion()
const _raycaster = new Raycaster()

export const release = (laser: Line, lasers: Group) => {
	lasers.remove(laser)
	laser.geometry.dispose();
	(laser.material as LineBasicMaterial).dispose()
}

export default (entry: Entry, lasers: Group, targets: Object3D[]) => {
	if (entry.laser) release(entry.laser.line, lasers)
	const compute_points = () => {
		_euler.setFromVector3(entry.rotation)
		const direction = FORWARD.clone().applyQuaternion(_quat.setFromEuler(_euler))

		_raycaster.set(entry.position, direction)
		_raycaster.far = RANGE
		_raycaster.layers.enable(SATELLITE_LAYER)

		const hit = _raycaster.intersectObjects(targets, false).find(h => h.instanceId !== entry.index)
		const end = hit ? hit.point : entry.position.clone().addScaledVector(direction, RANGE)

		return [entry.position, end] as [Vector3, Vector3]
	}

	const [r, g, b] = entry.color.map(channel => channel / 255)
	const laser = new Line(
		new BufferGeometry().setFromPoints(compute_points()),
		new LineBasicMaterial({ color: new Color().setRGB(r, g, b, SRGBColorSpace), linewidth: 4, fog: true })
	)
	laser.layers.set(SATELLITE_LAYER)
	entry.laser = {
		line: laser,
		compute_points
	}
	lasers.add(laser)

	setTimeout(() => {
		if (entry.laser?.line !== laser) return
		release(laser, lasers)
		entry.laser = undefined
	}, DURATION)

	return compute_points
}
