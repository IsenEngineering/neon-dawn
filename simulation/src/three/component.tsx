import { createEffect, createMemo, createSignal, lazy, onCleanup, Show } from 'solid-js';
import Notifications from '~/components/notifications';
import create_three from "~/three"
import { iss_quality } from "~/three/world/iss"
import { RenderingSettingsCtx, type RenderingSettingsStore } from "~/three/settings"

const ThreeLayout = lazy(() => import('~/components/three-layout'))


const ENTER_DELAY = 700 // ms

export default () => {
	const [parent, setParent] = createSignal<HTMLElement | null>(null)
	const [state, setState] = createSignal<'menu' | 'launching' | 'earth'>('menu')
	const [settings, setSettings] = createSignal<RenderingSettingsStore | null>(null)

	const instance = createMemo(async () => {
		const parent_resolved = await new Promise<HTMLElement>(res => {
			if (parent()) res(parent() as HTMLElement)
		})

		const instance = await create_three(parent_resolved)
		setSettings({
			shader: instance.shader,
			texture: instance.texture,
			fov: instance.fov,
			quality: instance.quality,
			iss_quality
		})

		return instance
	})

	onCleanup(() => instance().cleanup())

	createEffect(() => ({ state: state(), instance: instance() }), ({ state: next, instance }, prev) => {
		if (prev?.state === "menu" && next === "launching") {
			instance.enter()
			setTimeout(() => setState('earth'), ENTER_DELAY)
		}
	})

	return <RenderingSettingsCtx value={settings}>
		<Show when={instance()}>
			<Show when={state() !== "earth"}>
				<div class="absolute top-0 left-0 w-full h-full flex flex-col items-center justify-center py-64 z-20
					backdrop-blur-md bg-black/15 text-white gap-128 transition-[backdrop-filter,opacity] duration-500"
					style={state() === "launching" ? { "backdrop-filter": "blur(0)", opacity: 0 } : {}}
					onClick={() => setState('launching')}>
					<h1 class="font-black text-4xl sm:text-5xl md:text-6xl xl:text-9xl uppercase">Neon-dawn</h1>

					<p class="text-xs animate-pulse uppercase">Cliquez sur l'écran pour commencer</p>
				</div>
			</Show>
			<Show when={state() === "earth"}>
				<ThreeLayout />
				<Notifications/>
			</Show>
		</Show>
		<div id="three-parent" ref={setParent} class="absolute top-0 left-0 w-full h-full bg-black z-10"/>
	</RenderingSettingsCtx>
}
