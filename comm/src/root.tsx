import { createSignal, onSettled } from 'solid-js';
import './root.css';
import Accueil from "~/routes/accueil"
import three from "~/three/mod"

export default function App() {
	const [cleanup, setCleanup] = createSignal<null | (() => void)>(null)

	onSettled(() => {
		const parent = document.getElementById("three-parent") as HTMLElement

		three(parent).then(cleanfn => setCleanup(() => cleanfn))
		return () => {
			const clean = cleanup()
			if(clean) clean()
		}
	})

	return <div class="bg-black text-white min-h-dvh min-w-screen relative">
		<Accueil />
		<div id="three-parent" class="absolute top-0 left-0 w-full h-full z-10"/>
	</div>
}
