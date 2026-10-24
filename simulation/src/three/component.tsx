import { createEffect, createMemo, createSignal, onCleanup, onSettled, Show } from 'solid-js';
import three from "~/three/mod"

export default () => {
	const [parent, setParent] = createSignal<HTMLElement | null>(null)
	const [state, setState] = createSignal<'menu' | 'launching' | 'earth'>('menu')

	onSettled(() => {
		const parent = document.getElementById("three-parent") as HTMLElement

		setParent(parent)
	})

	const instance = createMemo(async () => {
		const parent_resolved = await new Promise<HTMLElement>(res => {
			if(parent()) res(parent() as HTMLElement)
		})

		return await three(parent_resolved)
	})

	onCleanup(() => instance().cleanup())

	createEffect(() => ({ state: state(), instance: instance() }), ({ state: next, instance }, prev) => {
		if (prev?.state === "menu" && next === "launching") {
			instance.enter()
			setTimeout(() => setState('earth'), 1000)
		}
	})

	return <>
		<Show when={state() !== "earth"}>
			<div class="absolute top-0 left-0 w-full h-full flex flex-col items-center justify-center py-64 z-20
				backdrop-blur-md bg-black/15 text-white gap-128 transition-[backdrop-filter,opacity] duration-500"
				style={state() === "launching" ? { "backdrop-filter": "blur(0)", opacity: 0 } : {}}
				onClick={() => setState('launching')}>
				<h1 class="font-black text-4xl sm:text-5xl md:text-6xl xl:text-9xl uppercase">Neon-dawn</h1>

				<p class="text-xs animate-pulse uppercase">Cliquez sur l'écran pour commencer</p>
			</div>
		</Show>
		<div id="three-parent" class="absolute top-0 left-0 w-full h-full bg-black z-10"/>
	</>
}
