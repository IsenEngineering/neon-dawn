import { Camera, Vector3 } from "three/webgpu"

export type Scroll = { type: 'scroll', progress: number } // progress: [0,1]
export type Close = { type: 'close' }
export type ConceptEvents = Scroll | Close

export default function setup_concept_broadcast(camera: Camera) {
	const ch = new BroadcastChannel('concept-scroll')

	// change camera from INIT_CONCEPT_CAMERA to another
	ch.addEventListener('message', (ev: MessageEvent<ConceptEvents>) => {
		if (ev.data.type === 'close') return ch.close()
		camera.position.setZ(7 + ev.data.progress * 3)
	})
}

export const close_concept_broadcast = () => {
	const ch = new BroadcastChannel('concept-scroll')
	ch.postMessage({ type: 'close' })
	ch.close()
}
