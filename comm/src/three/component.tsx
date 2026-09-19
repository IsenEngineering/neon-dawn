import { createSignal, onSettled } from 'solid-js';
import three from "~/three/mod"

export default () => {
	const [cleanup, setCleanup] = createSignal<null | (() => void)>(null)

	onSettled(() => {
		const parent = document.getElementById("three-parent") as HTMLElement

		three(parent).then(cleanfn => setCleanup(() => cleanfn))
		return () => {
			const clean = cleanup()
			if(clean) clean()
		}
	})

	return <div id="three-parent" class="absolute top-0 left-0 w-full h-full" />
}
