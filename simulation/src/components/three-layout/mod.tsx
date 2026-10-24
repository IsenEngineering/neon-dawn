import { createSignal, Show } from "solid-js"

import Expanded from "./expand"
import Settings, { SettingsMenu } from "./settings"
import Satellites, { SatellitesMenu } from "./satellites"
import Help from "./help"
export default () => {
	const expanded = createSignal(true)
	const settings = createSignal(false)
	const satellites = createSignal(false)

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
