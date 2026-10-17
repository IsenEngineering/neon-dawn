import { Camera, Mesh, Vector3 } from "three/webgpu"
import transition, { setup_page, TRANSITION_DURATION } from "./transition"
import { EARTH_POSITION, EARTH_ROTATION } from "../mesh/mod"
import setup_concept_page, { close_concept_broadcast } from "./concept"

export type Page = 'accueil' | 'blank' | 'equipe' | 'concept'

const pages = {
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
			position: new Vector3(6, 0, 7),
			rotation: new Vector3(-0.03, 0.05, 0.34)
		}
	}
}

type Payload = { callback: () => void, page: Page, duration?: number }
export type InnerNavigationEvent = CustomEvent<Payload>
export const innerNavigationDispatch = (payload: Payload) => {
	const main = document.querySelector("main") as HTMLElement | null
	if (main) {
		main.style.animation = 'fade-down .5s ease-in'
		main.style.opacity = '0'
	}

	const event = new CustomEvent('inner-navigation', {
		detail: payload
	}) satisfies InnerNavigationEvent

	window.dispatchEvent(event)
}

export default (earth: Mesh, camera: Camera) => {
	let page: Page = setup_page(earth, camera)

	let transition_update: null | ReturnType<typeof transition> = null

	window.addEventListener('inner-navigation', ev => {
		const event = ev as InnerNavigationEvent
		const duration = event.detail.duration || TRANSITION_DURATION

		transition_update = transition(earth, camera, event.detail.page, event.detail.duration)

		if(page === 'concept' && event.detail.page !== 'concept') close_concept_broadcast()
		if(page !== 'concept' && event.detail.page === 'concept') setup_concept_page(camera)

		page = event.detail.page

		setTimeout(event.detail.callback, duration * 1000 * 0.9)
		setTimeout(() => transition_update = null, duration * 1000)
	})

	return () => ({ transition_update, page })
}
