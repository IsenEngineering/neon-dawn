import { Camera, Vector3 } from "three/webgpu"
import { onSettled  } from "solid-js"

export type Scroll = { type: 'scroll', progress: number } // progress: [0,1]
export type Close = { type: 'close' }
export type ConceptEvents = Scroll | Close

// Positions clés de la caméra, réparties uniformément sur progress [0, 1]
// (index i => progress i / (N - 1)). Modifiables librement.
export const CONCEPT_CAMERA_POSITIONS: Vector3[] = [
	window.innerWidth < 768 ? new Vector3(-3, 3, 14) : new Vector3(-4, -3, 8), // la terre à droite de l'écran
	window.innerWidth < 768 ? new Vector3(-3, -12, 28) : new Vector3(0, 0, 15), // la terre au milieu en petit
	window.innerWidth < 768 ? new Vector3(-1, -15, 28) : new Vector3(-2, -6, 9), // la terre en haut à gauche de l'écran
	window.innerWidth < 768 ? new Vector3(0, 0, 9) : new Vector3(-1.5, -2, 7),   // la terre à droite de l'écran
	window.innerWidth < 768 ? new Vector3(35, 0, 25) : new Vector3(25, 0, 25),   // la terre disparaît à droite
	window.innerWidth < 768 ? new Vector3(50, 0, 25) : new Vector3(50, 0, 25), // on voit juste l'espace
]

export default function setup_concept_broadcast(camera: Camera) {
	const ch = new BroadcastChannel('concept-scroll')

	ch.addEventListener('message', (ev: MessageEvent<ConceptEvents>) => {
		if (ev.data.type === 'close') return ch.close()

		const last = CONCEPT_CAMERA_POSITIONS.length - 1
		const t = ev.data.progress * last
		const i = Math.min(Math.floor(t), last - 1)
		camera.position.lerpVectors(CONCEPT_CAMERA_POSITIONS[i], CONCEPT_CAMERA_POSITIONS[i + 1], t - i)
	})
}

export const close_concept_broadcast = () => {
	const ch = new BroadcastChannel('concept-scroll')
	ch.postMessage({ type: 'close' })
	ch.close()
}

export function useConcept() {
	onSettled(() => {
		const main = document.querySelector('main') as HTMLElement
		const main_h = main.getBoundingClientRect().height
		const ch = new BroadcastChannel('concept-scroll')

		const onScroll = () => {
			const progress = main.scrollTop / (main.scrollHeight - main_h)
			ch.postMessage({
				type: 'scroll',
				progress: Math.max(0, Math.min(progress, 1))
			})

			// let scrollTimer: number | undefined
			// throttle si on veut pas que l'action soit executée toutes les frames
			// clearTimeout(scrollTimer)
			// scrollTimer = setTimeout(() => {
					// code ici
			// }, 10)
		}

		main.addEventListener('scroll', onScroll)

		return () => {
			main.removeEventListener('scroll', onScroll)
			ch.postMessage({ type: 'close' })
			ch.close()
		}
	})
}
