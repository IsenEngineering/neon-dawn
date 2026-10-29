import { Camera, Euler, Mesh, Quaternion, Vector3 } from "three/webgpu";
import { EARTH_POSITION, EARTH_ROTATION } from "../mesh/mod";
import { Page } from "./mod";
import env from "@config";
import setup_concept_broadcast from "./concept";

export const TRANSITION_DURATION = 1.5 // s

const easeInOutCubic = (x: number) =>
	x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2

type Pose = { position: Vector3; quaternion: Quaternion }
const poseFromTarget = (t: { position: Vector3; rotation: Vector3 }): Pose => ({
	position: t.position.clone(),
	quaternion: new Quaternion().setFromEuler(new Euler().setFromVector3(t.rotation)),
})

const poseFromObject = (o: { position: Vector3; quaternion: Quaternion }): Pose => ({
	position: o.position.clone(),
	quaternion: o.quaternion.clone(),
})

const from_page = (page: Page) => {
	return {
		blank: {
			camera: {
				position: new Vector3(-0.3, -0.9, 2.27),
				rotation: new Vector3(-0.7, 0, 0)
			},
			earth: {
				position: EARTH_POSITION,
				rotation: EARTH_ROTATION
			}
		},
		accueil: {
			earth: {
				position: EARTH_POSITION,
				rotation: EARTH_ROTATION
			},
			camera: {
				position: new Vector3(0, 0, 5),
				rotation: new Vector3(0, 0, 0)
			}
		},
		equipe: {
			earth: {
				position: EARTH_ROTATION,
				rotation: EARTH_ROTATION
			},
			camera: {
				position: new Vector3(4, 1, 8),
				rotation: new Vector3(-0.03, 0.05, 0.34)
			}
		},
		concept: {
			earth: {
				position: EARTH_ROTATION,
				rotation: EARTH_ROTATION
			},
			camera: {
				position: window.innerWidth < 768 ? new Vector3(-3, 3, 14) : new Vector3(-4, -3, 8),
				rotation: new Vector3(-0.03, 0.05, 0.34)
			}
		}
	}[page]
}

export const setup_page = (earth: Mesh, camera: Camera): Page => {
	let page: Page = "accueil"
	if (location.pathname === env.base + "/inscription"
		|| location.pathname === env.base + "/admin"
		|| location.pathname.startsWith("/ticket/")) page = "blank"
	else if(location.pathname.startsWith(env.base + '/equipes')) page = "equipe"
	else if (location.pathname.startsWith(env.base + '/concept')) {
		page = "concept"
		setup_concept_broadcast(camera)
	}
	else page = "accueil"

	const target = from_page(page)

	earth.position.copy(target.earth.position)
	earth.quaternion.copy(new Quaternion().setFromEuler(new Euler().setFromVector3(target.earth.rotation)))

	camera.position.copy(target.camera.position)
	camera.quaternion.copy(new Quaternion().setFromEuler(new Euler().setFromVector3(target.camera.rotation)))
	return page
}

const pairs = (page: Page, earth: Mesh, camera: Camera) => {
	const target = from_page(page)

	return {
		from: {
			earth: poseFromObject(earth),
			camera: poseFromObject(camera)
		},
		to: {
			earth: poseFromTarget(target.earth),
			camera: poseFromTarget(target.camera)
		}
	}
}

export default (earth: Mesh, camera: Camera, page: Page, duration = TRANSITION_DURATION) => {
	let transition_progress = 0
	const { from, to } = pairs(page, earth, camera)

	return (dt: number, callback: (active: boolean) => void) => {
		if(transition_progress === 1) return callback(false)
		transition_progress = Math.min(transition_progress + dt / duration, 1)
		const k = easeInOutCubic(transition_progress)

		earth.quaternion.copy(from.earth.quaternion).slerp(to.earth.quaternion, k)
		camera.position.lerpVectors(from.camera.position, to.camera.position, k)
		earth.position.lerpVectors(from.earth.position, to.earth.position, k)
		camera.quaternion.copy(from.camera.quaternion).slerp(to.camera.quaternion, k)

		callback(true)
	}
}
