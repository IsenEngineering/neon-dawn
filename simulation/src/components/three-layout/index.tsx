import { createSignal, onSettled, Show, Signal } from "solid-js"

import Expanded from "./expand_button"
import Settings, { SettingsMenu } from "./settings/index"
import { Button as Satellites, SatellitesMenu } from "./satellites"
import Help from "./help_button"

export default () => {
	const expanded = createSignal(true)
	const settings = createSignal(false)
	const _satellites = createSignal(false)
	const satellites = [_satellites[0], (value: boolean) => {
		if(!value) {
			const event = new CustomEvent('satellite-menu-closing')
			document.dispatchEvent(event)
			setTimeout(() => _satellites[1](value), 300)
		} else _satellites[1](value)
	}] as Signal<boolean>

	onSettled(() => {
		const onKeyPress = (ev: KeyboardEvent) => {
			if (ev.key === " ") satellites[1](!satellites[0]())
			if (ev.key.toLowerCase() === "r") expanded[1](!expanded[0]())
		}

		document.addEventListener('keypress', onKeyPress)
		return () => document.removeEventListener('keypress', onKeyPress)
	})

	return <div class="absolute top-0 left-0 w-full h-full z-20 text-white pointer-events-none *:pointer-events-auto
		flex flex-col gap-1 items-end justify-start p-4 md:p-8"
		style="animation: fade-in 0.7s ease">
		<div class={[
			"p-1 2xl:p-2 border backdrop-blur-xs flex flex-row-reverse gap-1 transition-colors",
			expanded[0]() ? 'bg-black/25 border-white/25' : 'bg-transparent border-transparent' ]}>
			<Expanded expanded={expanded} />

			<Show when={expanded[0]()}>
				<Help/>
				<Settings settings={settings} />
				<Satellites satellites={satellites} />
			</Show>
		</div>
		<Show when={satellites[0]()}>
			<SatellitesMenu />
		</Show>
		<Show when={settings[0]()}>
			<SettingsMenu settings={settings}/>
		</Show>
	</div>
}
